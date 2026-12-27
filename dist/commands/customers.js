import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { forbidExtraPositionals, isHelpArg, oneOf, parseFlags, requirePositional, } from "../lib/args.js";
import { requireAuth } from "../lib/auth.js";
import { cleanCustomerId } from "../lib/ids.js";
import { stableRows } from "../lib/present.js";
import { COMMON_FLAGS, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { listAccessibleCustomers } from "../engine/customer.js";
import { runSearch } from "../engine/search.js";
import { genericFallback } from "../engine/curated.js";
export const CUSTOMERS_HELP = `google-ads-axi customers - Google Ads accounts (customers)

usage:
  customers list                 customer ids directly accessible to these credentials
  customers get <id>             descriptive name, manager flag, currency, time zone, status
  customers clients [--level <n>|all]   accounts under a manager (customer_client), default level 1 (direct)

flags:
  --customer <id>               account for clients (default GOOGLE_ADS_CUSTOMER_ID, else auto)
  --login-customer-id <id>      manager id (needed when acting on a manager account itself)
  --json / --full / --timeout <s>

Everything else falls through to the generic engine:
  customers mutate ...          MutateCustomer
  customers createCustomerClient --body '{...}' --confirm
  customers generateKeywordIdeas --body '{...}'
  (run \`google-ads-axi customers --help\` for every verb)

examples:
  google-ads-axi customers list
  google-ads-axi customers get 1234567890
  google-ads-axi customers clients --customer 1234567890
  google-ads-axi customers createCustomerClient --body '{"customerClient":{"descriptiveName":"New account","currencyCode":"USD","timeZone":"America/New_York"}}' --customer <manager-id> --confirm`;
const FLAGS = {
    ...COMMON_FLAGS,
    level: { type: "string" },
};
/** Subcommands this curated command owns; anything else is a generic catalog verb. */
export const OWNED = ["list", "get", "clients"];
export async function customersCommand(args, ctx) {
    const sub = args[0];
    if (isHelpArg(sub))
        return CUSTOMERS_HELP;
    if (!OWNED.includes(sub))
        return genericFallback(args, ctx, "customers");
    const commandPath = `google-ads-axi customers ${sub}`;
    const { values, positionals } = parseFlags(args.slice(1), commandPath, FLAGS);
    const view = viewOptions(values, ctx, commandPath);
    requireAuth(ctx, commandPath);
    if (sub === "list") {
        forbidExtraPositionals(positionals, 0, commandPath);
        const ids = await listAccessibleCustomers(ctx, commandPath);
        const out = { auth: ctx.config.accessToken !== undefined ? "access-token" : ctx.config.credentialType ?? "adc" };
        if (ids.length === 0) {
            out["result"] = "0 accounts accessible with these credentials";
            out["help"] = ["Add the service account's email (or user) to an account: Google Ads UI > Tools > Access and security", "https://developers.google.com/google-ads/api/docs/oauth/service-accounts"];
            return renderResult(out, view.json);
        }
        out["count"] = ids.length;
        out["customers"] = ids;
        out["help"] = [
            `Details: \`google-ads-axi customers get ${ids[0]}\``,
            `Query an account: \`google-ads-axi search --customer ${ids[0]} --resource campaign --fields campaign.id,campaign.name --limit 10\``,
            `Under a manager: \`google-ads-axi customers clients --customer <manager-id>\``,
        ];
        return renderResult(out, view.json);
    }
    if (sub === "get") {
        const raw = requirePositional(positionals, 0, "id", commandPath);
        forbidExtraPositionals(positionals, 1, commandPath);
        const id = cleanCustomerId(raw);
        if (id.length === 0)
            throw new AxiError(`${commandPath}: <id> must contain digits`, "VALIDATION_ERROR");
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: id,
            query: "SELECT customer.id, customer.descriptive_name, customer.manager, customer.currency_code, customer.time_zone, customer.status, customer.test_account, customer.auto_tagging_enabled, customer.final_url_suffix, customer.tracking_url_template FROM customer",
            maxRows: 1,
        });
        if (result.rows.length === 0) {
            return renderResult({ result: `customer ${id} returned no rows (not accessible, or a login-customer-id is required)` }, view.json);
        }
        const row = result.rows[0] ?? {};
        const customer = {
            id: row["customer.id"],
            name: row["customer.descriptive_name"],
            status: row["customer.status"],
            manager: row["customer.manager"],
            test_account: row["customer.test_account"],
            currency: row["customer.currency_code"],
            time_zone: row["customer.time_zone"],
            auto_tagging_enabled: row["customer.auto_tagging_enabled"],
        };
        const finalSuffix = row["customer.final_url_suffix"];
        if (finalSuffix !== undefined && finalSuffix !== "")
            customer["final_url_suffix"] = finalSuffix;
        const tracking = row["customer.tracking_url_template"];
        if (tracking !== undefined && tracking !== "")
            customer["tracking_url_template"] = tracking;
        const help = [`Campaigns: \`google-ads-axi campaigns list --customer ${id}\``, `Fields: \`google-ads-axi fields customer\``];
        if (row["customer.manager"] === true)
            help.push(`Manager account: pass --login-customer-id ${id} (or GOOGLE_ADS_LOGIN_CUSTOMER_ID) when acting on it or its clients`);
        return renderResult({ customer, help }, view.json);
    }
    // clients
    forbidExtraPositionals(positionals, 0, commandPath);
    const levelRaw = oneOf(values, "level", ["all", "1", "2", "3", "4", "5"]) ?? "1";
    const customer = await customerFrom(values, ctx, commandPath);
    const where = levelRaw === "all" ? [] : [`customer_client.level = ${levelRaw}`];
    const result = await runSearch(ctx, {
        ...callOptions(view, commandPath),
        customerId: customer.id,
        query: `SELECT customer_client.id, customer_client.descriptive_name, customer_client.manager, customer_client.level, customer_client.status, customer_client.currency_code, customer_client.time_zone FROM customer_client${where.length > 0 ? ` WHERE ${where.join(" AND ")}` : ""} LIMIT 1000`,
        maxRows: 1000,
    });
    const rows = result.rows.map((row) => ({
        id: row["customer_client.id"],
        name: row["customer_client.descriptive_name"],
        manager: row["customer_client.manager"] === true ? "manager" : undefined,
        level: row["customer_client.level"],
        status: row["customer_client.status"],
        currency: row["customer_client.currency_code"],
        time_zone: row["customer_client.time_zone"],
    }));
    const out = { count: rows.length, level: levelRaw };
    if (rows.length === 0) {
        out["result"] = `${customer.id} has no ${levelRaw === "all" ? "" : "direct "}client accounts visible to these credentials`;
        out["help"] = [`Is ${customer.id} a manager? \`google-ads-axi customers get ${customer.id}\``, `List all levels: rerun with --level all`];
    }
    else {
        out["clients"] = stableRows(rows);
        out["help"] = [
            `Switch: rerun any command with --customer ${rows[0]?.id}`,
            `Deeper: rerun with --level all`,
            ...(customer.source === "auto" ? [] : [`Manager details: \`google-ads-axi customers get ${customer.id}\``]),
        ];
    }
    return renderResult(out, view.json);
}
