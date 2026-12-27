import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { forbidExtraPositionals, isHelpArg, optionalInt, parseFlags, requirePositional, splitCsv, } from "../lib/args.js";
import { requireAuth } from "../lib/auth.js";
import { cleanCustomerId } from "../lib/ids.js";
import { stableRows } from "../lib/present.js";
import { COMMON_FLAGS, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { runSearch } from "../engine/search.js";
import { genericFallback } from "../engine/curated.js";
export const CAMPAIGNS_HELP = `google-ads-axi campaigns - browse campaigns; everything else through the generic engine

usage:
  campaigns list [--status ENABLED|PAUSED|REMOVED] [--channel SEARCH|DISPLAY|VIDEO|SHOPPING|PERFORMANCE_MAX|DEMAND_GEN|...]
                 [--metrics] [--period LAST_7_DAYS|LAST_30_DAYS|THIS_MONTH|LAST_MONTH|<start..end>] [--order-by <expr>] [--limit <n>]
  campaigns get <id> [--metrics] [--period ...]    attributes, budget, optional metrics
  campaigns mutate --operations <json> (--dry-run | --confirm)   create / update / remove (generic engine)
  campaigns enablePMaxBrandGuidelines --body <json> --confirm

flags:
  --metrics            add impressions, clicks, cost_micros, conversions for --period (default LAST_7_DAYS)
  --period <range>     GAQL date range or YYYY-MM-DD..YYYY-MM-DD; needs --metrics
  --status <enum>      filter campaign.status (default: hides REMOVED)
  --channel <enum>     filter campaign.advertising_channel_type
  --limit <n>          default 50
  --customer <id> --login-customer-id <id> --json --full --timeout <s>

examples:
  google-ads-axi campaigns list --metrics --limit 20
  google-ads-axi campaigns list --status ENABLED --channel SEARCH --metrics --period LAST_30_DAYS --order-by "metrics.cost_micros DESC"
  google-ads-axi campaigns get 1234567890 --metrics
  google-ads-axi campaigns mutate --operations '[{"update":{"resourceName":"customers/<cid>/campaigns/<id>","name":"New name"},"updateMask":"name"}]' --dry-run
  google-ads-axi campaigns mutate --operations @ops.json --confirm`;
const FLAGS = {
    ...COMMON_FLAGS,
    metrics: { type: "boolean" },
    period: { type: "string" },
    status: { type: "string" },
    channel: { type: "string" },
    "order-by": { type: "string" },
    limit: { type: "string" },
};
/** Subcommands this curated command owns; anything else is a generic catalog verb. */
export const OWNED = ["list", "get"];
const CHANNELS = ["SEARCH", "DISPLAY", "SHOPPING", "VIDEO", "DISCOVERY", "PERFORMANCE_MAX", "LOCAL", "SMART", "HOTEL", "DEMAND_GEN", "MULTI_CHANNEL"];
const STATUSES = ["ENABLED", "PAUSED", "REMOVED", "UNKNOWN", "UNSPECIFIED"];
const PERIODS = {
    LAST_7_DAYS: "LAST_7_DAYS",
    LAST_14_DAYS: "LAST_14_DAYS",
    LAST_30_DAYS: "LAST_30_DAYS",
    THIS_MONTH: "THIS_MONTH",
    LAST_MONTH: "LAST_MONTH",
    TODAY: "TODAY",
    YESTERDAY: "YESTERDAY",
    LAST_WEEK: "LAST_WEEK",
    LAST_BUSINESS_WEEK: "LAST_BUSINESS_WEEK",
    THIS_WEEK_SUN_TODAY: "THIS_WEEK_SUN_TODAY",
    THIS_WEEK_MON_TODAY: "THIS_WEEK_MON_TODAY",
    LAST_WEEK_SUN_SAT: "LAST_WEEK_SUN_SAT",
};
function periodClause(raw, commandPath) {
    if (raw === undefined)
        return "LAST_7_DAYS";
    const upper = raw.trim().toUpperCase();
    if (PERIODS[upper] !== undefined)
        return upper;
    const range = /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/.exec(raw.trim());
    if (range !== null)
        return `BETWEEN '${range[1]}' AND '${range[2]}'`;
    throw new AxiError(`${commandPath}: --period must be a named range (LAST_7_DAYS, LAST_30_DAYS, THIS_MONTH, ...) or YYYY-MM-DD..YYYY-MM-DD, got: ${raw}`, "VALIDATION_ERROR");
}
const METRIC_FIELDS = ["metrics.impressions", "metrics.clicks", "metrics.cost_micros", "metrics.conversions"];
function validateEnums(values, commandPath) {
    const status = typeof values["status"] === "string" ? values["status"].trim().toUpperCase() : undefined;
    if (status !== undefined && !STATUSES.includes(status)) {
        throw new AxiError(`${commandPath}: --status must be one of ${STATUSES.join(", ")}`, "VALIDATION_ERROR");
    }
    const channel = typeof values["channel"] === "string" ? values["channel"].trim().toUpperCase().replace(/-/g, "_") : undefined;
    if (channel !== undefined && !CHANNELS.includes(channel)) {
        throw new AxiError(`${commandPath}: --channel must be one of ${CHANNELS.join(", ")}`, "VALIDATION_ERROR");
    }
    return { status, channel };
}
export async function campaignsCommand(args, ctx) {
    const sub = args[0];
    if (isHelpArg(sub))
        return CAMPAIGNS_HELP;
    if (!OWNED.includes(sub))
        return genericFallback(args, ctx, "campaigns");
    const commandPath = `google-ads-axi campaigns ${sub}`;
    const { values, positionals } = parseFlags(args.slice(1), commandPath, FLAGS);
    const view = viewOptions(values, ctx, commandPath);
    const limit = optionalInt(values, "limit", { min: 1, max: 10_000 }) ?? (sub === "list" ? 50 : 1);
    const withMetrics = values["metrics"] === true;
    const period = periodClause(values["period"] === undefined ? undefined : String(values["period"]), commandPath);
    if (values["period"] !== undefined && !withMetrics) {
        throw new AxiError(`${commandPath}: --period needs --metrics`, "VALIDATION_ERROR", [`Add --metrics, or drop --period`]);
    }
    const { status, channel } = validateEnums(values, commandPath);
    const orderBy = typeof values["order-by"] === "string" && values["order-by"].trim().length > 0 ? values["order-by"].trim() : undefined;
    if (orderBy !== undefined && (orderBy.includes(";") || !/^\w[\w.]*\s*(ASC|DESC)?$/i.test(orderBy))) {
        throw new AxiError(`${commandPath}: --order-by must be one field with optional ASC/DESC, e.g. "metrics.cost_micros DESC"`, "VALIDATION_ERROR");
    }
    if (splitCsv(values["fields"]).length > 0) {
        throw new AxiError(`${commandPath}: unknown flag --fields; use \`google-ads-axi search --resource campaign --fields ...\` for other columns`, "VALIDATION_ERROR");
    }
    requireAuth(ctx, commandPath);
    const customer = await customerFrom(values, ctx, commandPath);
    const where = [];
    const fields = ["campaign.id", "campaign.name", "campaign.status", "campaign.advertising_channel_type", "campaign.bidding_strategy_type"];
    if (withMetrics) {
        fields.push(...METRIC_FIELDS);
        where.push(`segments.date ${period.startsWith("BETWEEN") ? period : `DURING ${period}`}`);
    }
    if (sub === "list") {
        forbidExtraPositionals(positionals, 0, commandPath);
        if (status !== undefined)
            where.push(`campaign.status = '${status}'`);
        else
            where.push("campaign.status != 'REMOVED'");
        if (channel !== undefined)
            where.push(`campaign.advertising_channel_type = '${channel}'`);
        const order = orderBy ?? (withMetrics ? "metrics.cost_micros DESC" : "campaign.name");
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT ${fields.join(",")} FROM campaign WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT ${limit}`,
            maxRows: limit,
        });
        const rows = result.rows.map((row) => ({
            id: row["campaign.id"],
            name: row["campaign.name"],
            status: row["campaign.status"],
            channel: row["campaign.advertising_channel_type"],
            bidding: row["campaign.bidding_strategy_type"],
            ...(withMetrics
                ? { impressions: row["metrics.impressions"], clicks: row["metrics.clicks"], cost_micros: row["metrics.cost_micros"], conversions: row["metrics.conversions"] }
                : {}),
        }));
        const out = { count: rows.length, customer: customer.id };
        if (withMetrics)
            out["period"] = period;
        if (rows.length === 0) {
            out["result"] = `0 campaigns matched${status ? ` status ${status}` : " (REMOVED hidden)"}`;
            out["help"] = [`Drop --status/--channel, or list removed ones with --status REMOVED`, `All fields: \`google-ads-axi fields campaign\``];
        }
        else {
            out["campaigns"] = stableRows(rows);
            out["help"] = [
                `Details: \`google-ads-axi campaigns get ${rows[0]?.id}${withMetrics ? " --metrics" : ""}\``,
                rows.length === limit ? `More: rerun with --limit ${Math.min(limit * 4, 10_000)}` : `Other columns: \`google-ads-axi search --resource campaign --fields campaign.id,campaign.start_date --limit 20\``,
            ];
        }
        return renderResult(out, view.json);
    }
    // get
    const rawId = requirePositional(positionals, 0, "id", commandPath);
    forbidExtraPositionals(positionals, 1, commandPath);
    const id = cleanCustomerId(rawId);
    if (id.length === 0)
        throw new AxiError(`${commandPath}: <id> must contain digits`, "VALIDATION_ERROR");
    const attributeFields = [
        "campaign.id",
        "campaign.name",
        "campaign.status",
        "campaign.serving_status",
        "campaign.advertising_channel_type",
        "campaign.bidding_strategy_type",
        "campaign.start_date",
        "campaign.end_date",
        "campaign_budget.amount_micros",
        "campaign.tracking_url_template",
        "campaign.final_url_suffix",
    ];
    const base = await runSearch(ctx, {
        ...callOptions(view, commandPath),
        customerId: customer.id,
        query: `SELECT ${attributeFields.join(",")} FROM campaign WHERE campaign.id = ${id}`,
        maxRows: 1,
    });
    if (base.rows.length === 0) {
        return renderResult({ result: `campaign ${id} not found in customer ${customer.id}`, help: [`List campaigns: \`google-ads-axi campaigns list --customer ${customer.id}\``] }, view.json);
    }
    const row = base.rows[0] ?? {};
    const campaign = {
        id: row["campaign.id"],
        name: row["campaign.name"],
        status: row["campaign.status"],
        serving_status: row["campaign.serving_status"],
        channel: row["campaign.advertising_channel_type"],
        bidding_strategy: row["campaign.bidding_strategy_type"],
        start_date: row["campaign.start_date"] === "" ? undefined : row["campaign.start_date"],
        end_date: row["campaign.end_date"] === "" ? undefined : row["campaign.end_date"],
        budget_amount_micros: row["campaign_budget.amount_micros"],
    };
    const tracking = row["campaign.tracking_url_template"];
    const suffix = row["campaign.final_url_suffix"];
    if (typeof tracking === "string" && tracking.length > 0)
        campaign["tracking_url_template"] = tracking;
    if (typeof suffix === "string" && suffix.length > 0)
        campaign["final_url_suffix"] = suffix;
    const out = { campaign };
    if (withMetrics) {
        const metrics = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT ${METRIC_FIELDS.join(",")} FROM campaign WHERE campaign.id = ${id} AND segments.date ${period.startsWith("BETWEEN") ? period : `DURING ${period}`}`,
            maxRows: 1,
        });
        const m = metrics.rows[0] ?? {};
        out["metrics"] = { period, impressions: m["metrics.impressions"] ?? 0, clicks: m["metrics.clicks"] ?? 0, cost_micros: m["metrics.cost_micros"] ?? 0, conversions: m["metrics.conversions"] ?? 0 };
    }
    out["help"] = [
        `Rename: \`google-ads-axi campaigns mutate --operations '[{"update":{"resourceName":"customers/${customer.id}/campaigns/${id}","name":"..."},"updateMask":"name"}]' --dry-run\``,
        `Ad groups: \`google-ads-axi search --resource ad_group --fields ad_group.id,ad_group.name --where "campaign.id = ${id}"\``,
        `Other fields: \`google-ads-axi fields campaign\``,
    ];
    return renderResult(out, view.json);
}
