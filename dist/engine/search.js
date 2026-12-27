import { AxiError } from "axi-sdk-js";
import { asRecord, asRecords } from "../api/client.js";
import { flattenRow, numericString } from "../lib/present.js";
import { redactGaql } from "../lib/gaql.js";
export const DEFAULT_MAX_ROWS = 1000;
export const MAX_MAX_ROWS = 50_000;
/** Field list from the SELECT clause, in query order (snake_case as written). */
export function selectFields(query) {
    const match = /\bSELECT\s+([\s\S]*?)\s+FROM\b/i.exec(query);
    if (match === null || match[1] === undefined)
        return [];
    return match[1]
        .split(",")
        .map((field) => field.trim())
        .filter((field) => field.length > 0);
}
function splitFieldMask(mask) {
    if (typeof mask !== "string" || mask.length === 0)
        return [];
    return mask
        .split(/[,\n]/)
        .map((path) => path.trim())
        .filter((path) => path.length > 0);
}
/** camelCase fieldMask path -> snake_case, e.g. campaign.resourceName -> campaign.resource_name. */
export function snakePath(path) {
    return path
        .split(".")
        .map((segment) => segment.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase())
        .join(".");
}
function collect(batches, select, maxRows) {
    const rows = [];
    let fieldMask = [];
    let truncated = false;
    const paths = select.length > 0 ? select : undefined;
    for (const batch of batches) {
        const mask = splitFieldMask(batch["fieldMask"]);
        if (mask.length > 0)
            fieldMask = mask;
        for (const row of asRecords(batch["results"])) {
            if (rows.length >= maxRows) {
                truncated = true;
                return { rows, fieldMask, truncated };
            }
            rows.push(flattenRow(row, paths));
        }
    }
    return { rows, fieldMask, truncated };
}
function latestMeta(batch, select) {
    const summary = asRecord(batch?.["summaryRow"]);
    return {
        ...(summary !== undefined ? { summaryRow: flattenRow(summary, select.length > 0 ? select : undefined) } : {}),
        ...(typeof batch?.["queryResourceConsumption"] === "string" ? { resourceConsumption: batch["queryResourceConsumption"] } : {}),
        ...(typeof batch?.["requestId"] === "string" ? { requestId: batch["requestId"] } : {}),
    };
}
export async function runSearch(ctx, options) {
    const maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;
    const mode = options.mode ?? "stream";
    const select = selectFields(options.query);
    if (mode === "stream") {
        const body = { query: options.query };
        if (options.summaryRow)
            body["summaryRowSetting"] = "SUMMARY_ROW_WITH_RESULTS";
        if (options.validateOnly)
            body["validateOnly"] = true;
        const batches = [];
        let count = 0;
        for await (const batch of ctx.client.stream(`customers/${options.customerId}/googleAds:searchStream`, body, options)) {
            batches.push(batch);
            count += asRecords(batch["results"]).length;
            if (count >= maxRows)
                break;
        }
        const collected = collect(batches, select, maxRows);
        return { ...collected, ...latestMeta(batches[batches.length - 1], select), truncated: collected.truncated || count >= maxRows, validatedOnly: options.validateOnly === true };
    }
    const body = { query: options.query };
    if (options.pageToken !== undefined)
        body["pageToken"] = options.pageToken;
    if (options.pageSize !== undefined)
        body["pageSize"] = options.pageSize;
    if (options.validateOnly)
        body["validateOnly"] = true;
    if (options.total || options.summaryRow) {
        body["searchSettings"] = {
            ...(options.summaryRow ? { returnSummaryRow: true } : {}),
            ...(options.total ? { returnTotalRowCount: true } : {}),
        };
    }
    const response = await ctx.client.request("POST", `customers/${options.customerId}/googleAds:search`, body, options);
    const payload = asRecord(response.body);
    if (payload === undefined) {
        throw new AxiError("Google Ads returned an unexpected empty search response", "API_ERROR", ["Retry, or run with --json to inspect the raw response"]);
    }
    const page = collect([payload], select, maxRows);
    const total = payload["totalResultsCount"];
    const totalNumber = total === undefined || total === null ? undefined : Number(numericString(String(total)));
    return {
        ...page,
        ...latestMeta(payload, select),
        ...(typeof payload["nextPageToken"] === "string" && payload["nextPageToken"].length > 0 ? { nextPageToken: payload["nextPageToken"] } : {}),
        ...(totalNumber !== undefined && Number.isFinite(totalNumber) ? { totalResultsCount: totalNumber } : {}),
        validatedOnly: options.validateOnly === true,
    };
}
/** Query text safe to echo in errors/help: quoted literals masked when PII-shaped fields are referenced. */
export function echoQuery(query) {
    return redactGaql(query);
}
/** Row count summary for help lines. */
export function rowCountLine(result, query) {
    return `${result.rows.length} row(s)${result.truncated ? ` (capped; more available)` : ""} for ${echoQuery(query).slice(0, 120)}`;
}
