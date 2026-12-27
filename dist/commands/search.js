import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { oneOf, optionalInt, parseFlags, requireString, splitCsv, stringList } from "../lib/args.js";
import { requireAuth } from "../lib/auth.js";
import { stableRows } from "../lib/present.js";
import { FIELDS_URL, GRAMMAR_URL, buildGaql, validateFieldNames, validateGaql, validateResourceName, withLimit } from "../lib/gaql.js";
import { COMMON_FLAGS, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { DEFAULT_MAX_ROWS, MAX_MAX_ROWS, echoQuery, runSearch, selectFields } from "../engine/search.js";
export const SEARCH_HELP = `google-ads-axi search - GAQL reporting (Google Ads Service SearchStream / Search)

usage:
  search --query "<gaql>"                              raw GAQL (unchanged except LIMIT from --limit)
  search --resource <resource> --fields a,b,c [--where ...] [--order-by ...] [--limit n]
        --resource campaign            FROM resource (list them: \`google-ads-axi fields resources\`)
        --fields campaign.id,campaign.name,metrics.clicks    SELECT fields (full dotted names; repeatable or comma-separated)
        --where "campaign.status = 'ENABLED'"  repeatable; ANDed; dates are YYYY-MM-DD and ranges finite
        --order-by "metrics.clicks DESC"      repeatable
        --limit <n>                    LIMIT n (<= 10000 for change_event)
        --max-rows <n>                 rows returned before stopping (default ${DEFAULT_MAX_ROWS}, max ${MAX_MAX_ROWS})
        --mode stream|page             stream = one request (default); page = 10,000-row pages
        --page-token <t>               fetch a later page (switches to page mode)
        --total                        include total_results_count (page mode; higher quota cost)
        --summary-row                  include the summary row
        --validate                     validateOnly: check the query without running it
        --no-omit-unselected           structured mode: skip PARAMETERS omit_unselected_resource_names=true
        --customer <id> --login-customer-id <id> --timeout <s> --json --full

tips:
  Look up selectable fields before querying: \`google-ads-axi fields <resource>\` (never guess).
  Status fields hold the CURRENT status; for metrics over a date range do not filter on status.
  Rows print flat (campaign.id, metrics.clicks) in TOON; --json prints the raw response rows.

examples:
  google-ads-axi search --resource campaign --fields campaign.id,campaign.name,metrics.clicks,metrics.cost_micros \\
    --where "segments.date DURING LAST_7_DAYS" --order-by "metrics.cost_micros DESC" --limit 10
  google-ads-axi search --query "SELECT campaign.id, campaign.name FROM campaign WHERE campaign.status = 'ENABLED'" --limit 5
  google-ads-axi search --query "SELECT change_event.change_date_time, change_event.client_type FROM change_event \\
    WHERE change_event.change_date_time DURING LAST_7_DAYS" --limit 10000 --max-rows 10000
  google-ads-axi search --resource ad_group --fields ad_group.id,ad_group.name,campaign.name --where "campaign.id = 1234567890"
  google-ads-axi search --query "..." --page-token <token> --total
grammar: ${GRAMMAR_URL}
fields: ${FIELDS_URL}`;
const FLAGS = {
    ...COMMON_FLAGS,
    query: { type: "string" },
    resource: { type: "string" },
    fields: { type: "string", multiple: true },
    where: { type: "string", multiple: true },
    "order-by": { type: "string", multiple: true },
    limit: { type: "string" },
    "max-rows": { type: "string" },
    mode: { type: "string" },
    "page-token": { type: "string" },
    total: { type: "boolean" },
    "summary-row": { type: "boolean" },
    validate: { type: "boolean" },
    "no-omit-unselected": { type: "boolean" },
};
export function buildQueryFromFlags(values, commandPath) {
    const raw = typeof values["query"] === "string" ? values["query"] : undefined;
    const resource = typeof values["resource"] === "string" ? values["resource"] : undefined;
    const fields = splitCsv(values["fields"]);
    const where = stringList(values, "where");
    const orderBy = stringList(values, "order-by");
    if (raw !== undefined && (resource !== undefined || fields.length > 0)) {
        throw new AxiError(`${commandPath}: use either --query or --resource/--fields, not both`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
    }
    if (raw === undefined) {
        if (resource === undefined || fields.length === 0) {
            throw new AxiError(`${commandPath}: needs --query <gaql> or --resource <r> --fields a,b`, "VALIDATION_ERROR", [
                `Example: ${commandPath} --resource campaign --fields campaign.id,campaign.name --limit 10`,
                `Run \`${commandPath} --help\` for usage`,
            ]);
        }
        validateResourceName(resource, commandPath);
        validateFieldNames(fields, commandPath);
        for (const condition of where) {
            if (condition.trim().length === 0 || condition.includes(";")) {
                throw new AxiError(`${commandPath}: --where entries must be single conditions without ';'`, "VALIDATION_ERROR", [`Example: --where "campaign.status = 'ENABLED'"`]);
            }
        }
        const query = buildGaql({
            resource,
            fields,
            where: where.length > 0 ? where : undefined,
            orderBy: orderBy.length > 0 ? orderBy : undefined,
            omitUnselectedResourceNames: values["no-omit-unselected"] !== true,
        });
        return { query, resource };
    }
    validateGaql(raw, commandPath);
    return { query: raw };
}
export async function searchCommand(args, ctx) {
    const commandPath = "google-ads-axi search";
    const { values, positionals } = parseFlags(args, commandPath, FLAGS);
    if (positionals.length > 0) {
        throw new AxiError(`${commandPath}: unexpected argument${positionals.length > 1 ? "s" : ""}: ${positionals.join(" ")}`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
    }
    if (args.length === 0)
        return SEARCH_HELP;
    requireString(values, "query", commandPath);
    const limit = optionalInt(values, "limit", { min: 1, max: 1_000_000 });
    const maxRows = optionalInt(values, "max-rows", { min: 1, max: MAX_MAX_ROWS }) ?? DEFAULT_MAX_ROWS;
    const modeFlag = oneOf(values, "mode", ["stream", "page"]);
    const pageToken = typeof values["page-token"] === "string" && values["page-token"].length > 0 ? values["page-token"] : undefined;
    const total = values["total"] === true;
    const summaryRow = values["summary-row"] === true;
    const validate = values["validate"] === true;
    const mode = modeFlag ?? (pageToken !== undefined || total ? "page" : "stream");
    if (mode === "stream" && (pageToken !== undefined || total)) {
        throw new AxiError(`${commandPath}: --page-token and --total need --mode page`, "VALIDATION_ERROR", [`Add --mode page`]);
    }
    const { query: built, resource } = buildQueryFromFlags(values, commandPath);
    const query = limit !== undefined ? withLimit(built, limit) : built;
    const view = viewOptions(values, ctx, commandPath);
    requireAuth(ctx, commandPath);
    const customer = await customerFrom(values, ctx, commandPath);
    const result = await runSearch(ctx, {
        ...callOptions(view, commandPath),
        customerId: customer.id,
        query,
        mode,
        pageToken,
        maxRows: limit !== undefined ? Math.min(limit, maxRows) : maxRows,
        summaryRow,
        validateOnly: validate,
        total,
    });
    const select = selectFields(query);
    const out = {};
    if (validate) {
        out["valid"] = true;
        out["query"] = echoQuery(query);
        out["help"] = [`Run without --validate to fetch rows (max ${maxRows})`, `Fields: \`google-ads-axi fields ${resource ?? "<resource>"}\``];
        return renderResult(out, view.json);
    }
    if (view.json) {
        const raw = { results: result.rows, field_mask: result.fieldMask };
        if (result.nextPageToken !== undefined)
            raw["next_page_token"] = result.nextPageToken;
        if (result.totalResultsCount !== undefined)
            raw["total_results_count"] = result.totalResultsCount;
        if (result.summaryRow !== undefined)
            raw["summary_row"] = result.summaryRow;
        if (result.resourceConsumption !== undefined)
            raw["query_resource_consumption"] = result.resourceConsumption;
        if (result.truncated)
            raw["truncated"] = true;
        return JSON.stringify(raw, null, 2);
    }
    out["count"] = result.rows.length;
    if (result.rows.length === 0) {
        out["result"] = "0 rows matched the query";
    }
    else {
        out["rows"] = stableRows(result.rows);
    }
    if (result.totalResultsCount !== undefined)
        out["total_results_count"] = result.totalResultsCount;
    if (result.nextPageToken !== undefined)
        out["next_page_token"] = result.nextPageToken;
    if (result.summaryRow !== undefined)
        out["summary"] = result.summaryRow;
    if (result.resourceConsumption !== undefined)
        out["resource_cost"] = result.resourceConsumption;
    if (result.truncated)
        out["truncated"] = `stopped at ${result.rows.length} rows (--max-rows)`;
    const help = [];
    if (result.rows.length === 0) {
        help.push("Check the resource and fields with `google-ads-axi fields <resource>`; widen the date range or drop filters");
    }
    else {
        if (result.truncated)
            help.push(`More rows: rerun with --max-rows ${Math.min(maxRows * 5, MAX_MAX_ROWS)} or --mode page with --page-token`);
        if (result.nextPageToken !== undefined)
            help.push(`Next page: rerun with --page-token ${result.nextPageToken}`);
        if (!result.truncated && result.nextPageToken === undefined && limit === undefined && result.rows.length === maxRows) {
            help.push(`Reached --max-rows ${maxRows}; rerun with a larger --max-rows if more rows exist`);
        }
        if (select.length > 0)
            help.push(`Fields: \`google-ads-axi fields ${select[0]?.split(".")[0] ?? resource ?? "<resource>"}\` for other selectable metrics and segments`);
        help.push(`Narrow with --where, or add --summary-row for totals`);
    }
    out["help"] = help;
    return out;
}
