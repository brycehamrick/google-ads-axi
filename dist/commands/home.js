import { authMethodOf } from "../lib/env.js";
import { stableRows } from "../lib/present.js";
import { DOCS_SA, CONSOLE_ADS_API } from "../lib/env.js";
import { listAccessibleCustomers } from "../engine/customer.js";
import { runSearch } from "../engine/search.js";
/**
 * AXI principles 7, 8, 9: the no-argument home view is live content, not
 * help. Unauthenticated runs make zero network calls; authenticated runs make
 * a handful of cheap calls (one quota-free account lookup plus three GAQL
 * queries) and degrade gracefully when any of them fails.
 */
export const COMMAND_GROUPS = "search fields customers campaigns assets labels negative-keywords shared-sets resources reference discovery api setup + ~100 generic resources (`google-ads-axi resources`)";
const HELP = [
    "Run `google-ads-axi search --resource campaign --fields campaign.id,campaign.name,metrics.clicks,metrics.cost_micros --where \"segments.date DURING LAST_7_DAYS\" --order-by \"metrics.cost_micros DESC\" --limit 10` to pull numbers",
    "Run `google-ads-axi fields campaign` before querying to see selectable fields",
    "Run `google-ads-axi campaigns list --metrics` for the campaign overview",
];
export async function homeCommand(_args, ctx) {
    const method = authMethodOf(ctx.config);
    const out = { auth: method };
    // Developer tokens were sunset on 2026-09-09: report one only when the legacy variable is still set.
    if (ctx.config.developerToken !== undefined)
        out["developer_token"] = "set (optional; ignored by the API since the 2026-09-09 sunset)";
    if (ctx.config.readOnly)
        out["mode"] = "read-only";
    if (ctx.config.loginCustomerId !== undefined)
        out["login_customer_id"] = ctx.config.loginCustomerId;
    if (method === "none") {
        out["setup"] = `export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json (${DOCS_SA}); API access is granted per Google Cloud project (${CONSOLE_ADS_API})`;
        out["commands"] = COMMAND_GROUPS;
        out["help"] = [
            "Run `google-ads-axi --help` for the command list",
            "Export GOOGLE_APPLICATION_CREDENTIALS to unlock live data",
            `Production accounts need Explorer / Basic access for the Cloud project that owns the credentials: ${CONSOLE_ADS_API}`,
            "Run `google-ads-axi setup hooks` for ambient context in every session",
        ];
        return out;
    }
    let accessible;
    try {
        accessible = await listAccessibleCustomers(ctx, "google-ads-axi");
    }
    catch (error) {
        out["accounts"] = `unavailable (${error instanceof Error ? error.message.split("\n")[0] : "error"}; run \`google-ads-axi customers list\` to see why)`;
        out["commands"] = COMMAND_GROUPS;
        out["help"] = ["Run `google-ads-axi customers list` to diagnose access", "Run `google-ads-axi --help` for the command list"];
        return out;
    }
    out["accessible_accounts"] = accessible.length;
    if (accessible.length > 0 && accessible.length <= 10)
        out["account_ids"] = accessible;
    const customerId = ctx.config.customerId ?? (accessible.length === 1 ? accessible[0] : undefined);
    if (customerId === undefined) {
        out["customer"] = "not selected (pass GOOGLE_ADS_CUSTOMER_ID when several accounts are accessible)";
        out["commands"] = COMMAND_GROUPS;
        out["help"] = [
            "Run `google-ads-axi customers clients --customer <manager-id>` to browse accounts under a manager",
            "Set GOOGLE_ADS_CUSTOMER_ID=<id> so the home view shows that account",
            "Run `google-ads-axi --help` for the command list",
        ];
        return out;
    }
    const opts = { commandPath: "google-ads-axi", timeoutMs: 20_000 };
    const settle = (promise) => Promise.allSettled([promise]).then((results) => results[0]);
    const firstLine = (reason) => (reason instanceof Error ? reason.message.split("\n")[0] ?? "error" : "error");
    // One call first: manager accounts cannot serve metrics at all, so the rest of the view branches on it.
    const info = await settle(runSearch(ctx, {
        ...opts,
        customerId,
        maxRows: 1,
        query: "SELECT customer.id, customer.descriptive_name, customer.manager, customer.currency_code, customer.time_zone, customer.status, customer.test_account FROM customer",
    }));
    const infoRow = info.status === "fulfilled" ? info.value.rows[0] : undefined;
    out["customer"] = infoRow
        ? { id: customerId, name: infoRow["customer.descriptive_name"], status: infoRow["customer.status"], manager: infoRow["customer.manager"], currency: infoRow["customer.currency_code"], time_zone: infoRow["customer.time_zone"], test_account: infoRow["customer.test_account"], source: ctx.config.customerId !== undefined ? "env" : "auto" }
        : {
            id: customerId,
            // Carry Google's reason (already redacted by the error mapper) instead of guessing.
            note: info.status === "rejected" ? `details unavailable (${firstLine(info.reason)})` : "details unavailable (no rows returned: not accessible, or a login-customer-id is required for manager accounts)",
        };
    if (infoRow?.["customer.manager"] === true) {
        // Manager: list the direct client accounts instead of asking for metrics Google will refuse.
        const clients = await settle(runSearch(ctx, {
            ...opts,
            customerId,
            maxRows: 20,
            query: "SELECT customer_client.id, customer_client.descriptive_name, customer_client.status, customer_client.manager, customer_client.currency_code, customer_client.time_zone FROM customer_client WHERE customer_client.level = 1 ORDER BY customer_client.descriptive_name LIMIT 20",
        }));
        if (clients.status === "fulfilled" && clients.value.rows.length > 0) {
            out["clients"] = stableRows(clients.value.rows.map((row) => ({ id: row["customer_client.id"], name: row["customer_client.descriptive_name"], status: row["customer_client.status"], manager: row["customer_client.manager"], currency: row["customer_client.currency_code"] })));
            if (clients.value.rows.length === 20)
                out["clients_note"] = "first 20 direct client accounts";
        }
        else if (clients.status === "rejected") {
            out["clients"] = `unavailable (${firstLine(clients.reason)})`;
        }
        else {
            out["result"] = `${customerId} has no direct client accounts visible to these credentials`;
        }
        out["commands"] = COMMAND_GROUPS;
        out["help"] = [
            `Switch: rerun any command with --customer <client id>, or set GOOGLE_ADS_CUSTOMER_ID=<client id> for the home view`,
            "All levels: `google-ads-axi customers clients --level all`; one client: `google-ads-axi customers get <id>`",
            `Metrics live on client accounts: \`google-ads-axi campaigns list --customer <client id> --metrics\``,
            "Run `google-ads-axi --help` for the command list",
        ];
        return out;
    }
    // GAQL never collapses rows: `FROM campaign` is one row per campaign, so account totals come from
    // `FROM customer` and the per-status overview is summed here from the per-campaign rows.
    const [totals, byCampaign, top] = await Promise.all([
        settle(runSearch(ctx, {
            ...opts,
            customerId,
            maxRows: 1,
            query: "SELECT metrics.clicks, metrics.impressions, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM customer WHERE segments.date DURING LAST_7_DAYS",
        })),
        settle(runSearch(ctx, {
            ...opts,
            customerId,
            maxRows: 10_000,
            query: "SELECT campaign.status, metrics.clicks, metrics.impressions, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date DURING LAST_7_DAYS",
        })),
        settle(runSearch(ctx, {
            ...opts,
            customerId,
            maxRows: 5,
            query: "SELECT campaign.id, campaign.name, campaign.status, metrics.clicks, metrics.cost_micros FROM campaign WHERE segments.date DURING LAST_7_DAYS AND campaign.status = 'ENABLED' ORDER BY metrics.cost_micros DESC LIMIT 5",
        })),
    ]);
    const totalRow = totals.status === "fulfilled" ? totals.value.rows[0] : undefined;
    if (totalRow !== undefined) {
        out["last_7_days"] = {
            clicks: totalRow["metrics.clicks"] ?? 0,
            impressions: totalRow["metrics.impressions"] ?? 0,
            cost_micros: totalRow["metrics.cost_micros"] ?? 0,
            conversions: totalRow["metrics.conversions"] ?? 0,
            conversions_value: totalRow["metrics.conversions_value"],
        };
    }
    else if (totals.status === "rejected") {
        out["last_7_days"] = `unavailable (${firstLine(totals.reason)})`;
    }
    if (byCampaign.status === "fulfilled" && byCampaign.value.rows.length > 0) {
        const sum = new Map();
        for (const row of byCampaign.value.rows) {
            const status = String(row["campaign.status"] ?? "UNKNOWN");
            const bucket = sum.get(status) ?? { campaigns: 0, clicks: 0, cost_micros: 0 };
            bucket.campaigns += 1;
            bucket.clicks += Number(row["metrics.clicks"] ?? 0);
            bucket.cost_micros += Number(row["metrics.cost_micros"] ?? 0);
            sum.set(status, bucket);
        }
        out["campaigns_by_status"] = [...sum.entries()]
            .map(([status, b]) => ({ status, campaigns: b.campaigns, clicks: b.clicks, cost_micros: b.cost_micros }))
            .sort((a, b) => b.cost_micros - a.cost_micros || b.campaigns - a.campaigns);
        if (byCampaign.value.truncated)
            out["campaigns_by_status_note"] = "summed from the first 10000 campaigns";
    }
    else if (byCampaign.status === "rejected") {
        out["campaigns_by_status"] = `unavailable (${firstLine(byCampaign.reason)})`;
    }
    if (top.status === "fulfilled") {
        out["top_campaigns"] = stableRows(top.value.rows.map((row) => ({ id: row["campaign.id"], name: row["campaign.name"], status: row["campaign.status"], clicks: row["metrics.clicks"], cost_micros: row["metrics.cost_micros"] })));
        if (top.value.rows.length === 0)
            out["result"] = `0 enabled campaigns with activity in the last 7 days`;
    }
    out["commands"] = COMMAND_GROUPS;
    out["help"] = HELP;
    return out;
}
