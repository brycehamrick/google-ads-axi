import { readFileSync } from "node:fs";
import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { isHelpArg, parseJsonFileFlag, parseJsonFlag, parseJsonText, splitPairs, stringList, stringOf, parseFlags, optionalInt, } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { asRecord, asRecords } from "../api/client.js";
import { clean, numericString, stableRows, summarizeResults, truncateDeep } from "../lib/present.js";
import { redact } from "../lib/env.js";
import { API_VERSION } from "../api/catalog.js";
import { GAQL_RESOURCE_OF, collectionOf, isWriteMethod, resolveVerb, verbSuggestions } from "./catalog.js";
import { COMMON_FLAGS, callOptions, customerFrom, viewOptions } from "./flags.js";
import { buildRequest, previewOf, acceptsPaging } from "./request.js";
import { partialFailures } from "../api/errors.js";
/**
 * The catalog-driven generic command: `google-ads-axi <resource> <verb>`.
 * Covers every REST method with one consistent contract (flags, gating,
 * presentation); curated commands reuse `executeMethod` with friendlier
 * flags over the same engine.
 */
export const GENERIC_FLAGS = {
    ...COMMON_FLAGS,
    id: { type: "string", multiple: true },
    body: { type: "string" },
    set: { type: "string", multiple: true },
    operations: { type: "string" },
    "dry-run": { type: "boolean" },
    "page-token": { type: "string" },
    "page-size": { type: "string" },
    confirm: { type: "boolean" },
};
export function verbUsage(method) {
    const bound = method.params.some((p) => p.n !== "customerId");
    const hasOps = method.f.some((f) => f.n === "operations");
    const bodyPart = hasOps ? " --operations <json> | --body <json>" : method.f.length > 0 ? " [--body <json>] [--set k=v]" : "";
    const gate = method.write ? (method.validate ? " (--dry-run | --confirm)" : " --confirm") : "";
    return `${method.m}${bound ? " <id>" : ""}${bodyPart}${gate}`;
}
function requestShape(method) {
    const shown = method.f.slice(0, 10).map((f) => {
        const values = f.e?.filter((e) => !["UNSPECIFIED", "UNKNOWN"].includes(e));
        return `${f.n}: ${f.t}${values && values.length > 0 ? ` {${values.join("|")}}` : ""}`;
    });
    return shown.length === 0 ? "(no request body)" : `${shown.join(", ")}${method.f.length > 10 ? `, +${method.f.length - 10} more` : ""}`;
}
export function resourceHelp(resource) {
    const lines = [];
    const needsCustomer = resource.methods.some((m) => m.params.some((p) => p.n === "customerId"));
    const collections = new Set(resource.methods.map((m) => collectionOf(m)).filter((c) => c !== undefined));
    const where = needsCustomer ? `customers/{customer}/${[...collections].join("|")}` : "API root, no customer";
    lines.push(`google-ads-axi ${resource.r} - ${resource.label} (${where})`);
    lines.push("");
    lines.push("verbs:");
    const width = Math.max(...resource.methods.map((m) => verbUsage(m).length), 10);
    for (const method of resource.methods) {
        lines.push(`  ${verbUsage(method).padEnd(width)}  ${method.d ?? ""}`);
        lines.push(`  ${"".padEnd(width)}  request: ${requestShape(method)}`);
        if (method.media)
            lines.push(`  ${"".padEnd(width)}  media: resumable upload (--file <path>), max ${Math.round((method.media.maxBytes ?? 0) / 1024 / 1024)} MB`);
    }
    lines.push("");
    lines.push("flags:");
    lines.push("  --customer <id>             customer id (default: GOOGLE_ADS_CUSTOMER_ID, else auto when only one is accessible)");
    lines.push("  --id <id>                   item id or full resource name for verbs bound to one item (positionals work too)");
    lines.push("  --body <json> | @file.json  the request message");
    lines.push("  --set k=v                   individual request fields (repeatable; JSON values)");
    lines.push("  --operations <json>|@file   shortcut for --body '{\"operations\": [...]}'");
    lines.push("  --dry-run                   validateOnly: server-side validation, no changes, no --confirm");
    lines.push("  --page-token <t> --page-size <n>   for paged verbs");
    lines.push("  --login-customer-id <id>    manager (MCC) id; else GOOGLE_ADS_LOGIN_CUSTOMER_ID");
    lines.push("  --linked-customer-id <id>   partners acting on a linked account");
    lines.push("  --timeout <seconds>         per-call timeout (default GOOGLE_ADS_TIMEOUT_MS)");
    lines.push("  --confirm                   required for every mutating verb");
    lines.push("  --json / --full             raw JSON output / untruncated strings");
    lines.push("");
    lines.push("examples:");
    const mutate = resource.methods.find((m) => m.m === "mutate");
    const read = resource.methods.find((m) => !isWriteMethod(m));
    const itemVerb = resource.methods.find((m) => m.params.some((p) => p.n !== "customerId"));
    if (mutate !== undefined) {
        lines.push(`  google-ads-axi ${resource.r} mutate --operations '[{"create":{}}]' --dry-run`);
        lines.push(`  google-ads-axi ${resource.r} mutate --operations @ops.json --confirm`);
    }
    else if (read !== undefined) {
        lines.push(`  google-ads-axi ${resource.r} ${read.m}${read.f.length > 0 ? ` --body '{...}'` : ""}`);
    }
    if (itemVerb !== undefined)
        lines.push(`  google-ads-axi ${resource.r} ${itemVerb.m} <id>${itemVerb.write ? " --confirm" : ""}`);
    const gaql = GAQL_RESOURCE_OF[resource.r];
    if (gaql !== undefined)
        lines.push(`  google-ads-axi search --resource ${gaql} --fields ${gaql}.id --limit 10   # read ${resource.r}`);
    return lines.join("\n");
}
/** `<resource> <verb> --help`: one verb's usage, every request field, and the REST reference link. */
export function verbHelp(resource, method) {
    const lines = [];
    lines.push(`google-ads-axi ${resource.r} ${method.m} - ${method.d ?? resource.label}`);
    lines.push("");
    lines.push(`usage: google-ads-axi ${resource.r} ${verbUsage(method)}`);
    lines.push(`request: ${method.h} ${method.p}${method.req ? `  (${method.req})` : ""}`);
    lines.push("");
    lines.push("path parameters:");
    for (const param of method.params) {
        const customer = param.n === "customerId";
        const collection = param.c ?? collectionOf(method) ?? "items";
        const description = customer
            ? "customer id (--customer, GOOGLE_ADS_CUSTOMER_ID, or auto when only one account is accessible)"
            : param.full
                ? `full resource name, or a bare id expanded to customers/{customer}/${collection}/{id}`
                : "id";
        lines.push(customer ? "  {customer}" : `  <${param.n}>`);
        lines.push(`    ${description}`);
    }
    lines.push("");
    lines.push("request fields (--body <json> or --set name=value):");
    if (method.f.length === 0)
        lines.push("  (none: the request has no body)");
    const width = Math.max(...method.f.map((f) => f.n.length), 10);
    for (const field of method.f) {
        const values = field.e?.filter((e) => !["UNSPECIFIED", "UNKNOWN"].includes(e));
        lines.push(`  ${field.n.padEnd(width)}  ${field.t}${values && values.length > 0 ? ` {${values.join("|")}}` : ""}`);
        if (field.d)
            lines.push(`  ${"".padEnd(width)}  ${field.d}`);
    }
    if (method.q && method.q.length > 0) {
        lines.push("");
        lines.push(`query parameters: ${method.q.join(", ")}${method.q.includes("pageSize") ? " (--page-size, --page-token)" : ""}`);
    }
    if (method.media) {
        lines.push("");
        lines.push(`media: resumable upload, accepts ${method.media.accept.join(", ")}, max ${Math.round((method.media.maxBytes ?? 0) / 1024 / 1024)} MB`);
    }
    lines.push("");
    lines.push("flags:");
    lines.push("  --body <json> | @file.json  the request message");
    lines.push("  --set k=v                   individual request fields (repeatable; JSON values)");
    if (method.f.some((f) => f.n === "operations"))
        lines.push("  --operations <json>|@file   shortcut for --body '{\"operations\": [...]}'");
    if (method.validate)
        lines.push("  --dry-run                   validateOnly: server-side validation, no changes, no --confirm");
    if (method.q?.includes("pageToken"))
        lines.push("  --page-token <t> --page-size <n>   paging");
    if (method.write)
        lines.push("  --confirm                   required for this verb (refused under GOOGLE_ADS_READ_ONLY)");
    lines.push("  --json / --full             raw JSON output / untruncated strings");
    lines.push("  --customer <id> --login-customer-id <id> --linked-customer-id <id> --timeout <seconds>");
    lines.push("");
    // Google hosts per-method reference pages under reference/rpc/<version>/<Message>; the request message
    // (or response for body-less GETs) is the one name the catalog always knows.
    const message = method.req ?? method.res;
    const reference = ["https://developers.google.com/google-ads/api/reference/rpc", API_VERSION, message ?? ""].filter((part) => part.length > 0).join("/");
    lines.push(`reference: ${reference}${method.req ? "" : "  (response message; this verb takes no request body)"}`);
    return lines.join("\n");
}
/** --set k=v pairs; values parse as JSON when they can. */
export function parseSets(values) {
    const out = {};
    for (const pair of splitPairs(values["set"])) {
        const eq = pair.indexOf("=");
        if (eq <= 0) {
            throw new AxiError(`--set entries must be key=value, got: ${pair}`, "VALIDATION_ERROR", ["Example: --set responseContentType=MUTABLE_RESOURCE"]);
        }
        const key = pair.slice(0, eq).trim();
        const raw = pair.slice(eq + 1).trim();
        let value = raw;
        try {
            value = JSON.parse(raw);
        }
        catch {
            // plain string
        }
        out[key] = value;
    }
    return out;
}
/** A JSON object flag, inline or `@file.json`. */
export function jsonObjectFlag(values, name, commandPath) {
    const raw = stringOf(values, name);
    if (raw === undefined)
        return undefined;
    const parsed = raw.startsWith("@") ? parseJsonFileFlag(values, name, (path) => readFileSync(path, "utf8")) : parseJsonFlag(values, name);
    if (parsed === undefined)
        return undefined;
    const record = asRecord(parsed);
    if (record === undefined) {
        throw new AxiError(`${commandPath}: --${name} must be a JSON object`, "VALIDATION_ERROR", ["Quote inline JSON in single quotes, or pass @file.json"]);
    }
    return record;
}
/** A JSON array flag, inline or `@file.json`. */
export function jsonArrayFlag(values, name, commandPath) {
    const raw = stringOf(values, name);
    if (raw === undefined)
        return undefined;
    const parsed = raw.startsWith("@")
        ? parseJsonFileFlag(values, name, (path) => readFileSync(path, "utf8"))
        : stringOf(values, name) === undefined
            ? undefined
            : parseJsonText(raw, name);
    if (parsed === undefined)
        return undefined;
    if (!Array.isArray(parsed)) {
        throw new AxiError(`${commandPath}: --${name} must be a JSON array`, "VALIDATION_ERROR", [`Example: --${name} '[{"create":{"name":"..."}}]' or @file.json`]);
    }
    return parsed;
}
/** Gate, call, and present one catalog method. */
export async function executeMethod(ctx, resource, method, inputs, view) {
    const commandPath = `google-ads-axi ${resource.r} ${method.m}`;
    requireAuth(ctx, commandPath);
    const built = buildRequest(method, inputs, commandPath);
    const preview = previewOf(resource, method, built, inputs.dryRun);
    if (isWriteMethod(method) && !inputs.dryRun) {
        requireWrite(ctx, commandPath, preview);
        if (!view.confirmed) {
            throw new AxiError(`${commandPath} requires --confirm to proceed`, "VALIDATION_ERROR", [
                `Would ${preview}`,
                method.validate ? "Rerun with --dry-run to validate server-side without committing, or with --confirm to apply" : "Rerun with --confirm to apply",
            ]);
        }
    }
    const body = built.body;
    const response = await ctx.client.request(method.h, built.path, Object.keys(body).length === 0 ? undefined : body, callOptions(view, commandPath));
    return presentGeneric(ctx, resource, method, response.body, view, inputs);
}
/** Presentation shared by the generic command and curated pass-throughs. */
export function presentGeneric(ctx, resource, method, body, view, inputs) {
    const out = {};
    const help = [];
    const payload = asRecord(body);
    if (Array.isArray(body)) {
        const rows = stableRows(asRecords(body).map((row) => clean(row)));
        out["count"] = rows.length;
        out["items"] = truncateDeep(rows, 300, !view.full).value;
        if (rows.length === 0)
            out["result"] = `${method.m} returned 0 items`;
    }
    else if (payload !== undefined && Array.isArray(payload["results"])) {
        const results = asRecords(payload["results"]);
        const summarized = summarizeResults(payload) ?? [];
        const rows = results.map((row, index) => {
            const base = summarized[index] ?? {};
            if (Object.keys(base).length > 0)
                return base;
            return truncateDeep(clean(row), 120, !view.full).value;
        });
        out["count"] = rows.length;
        out["results"] = stableRows(rows);
        if (rows.length === 0)
            out["result"] = method.write ? `${method.m} returned no results (nothing matched the operations)` : `${method.m} returned 0 results`;
        if (typeof payload["nextPageToken"] === "string" && payload["nextPageToken"].length > 0) {
            out["next_page_token"] = payload["nextPageToken"];
            help.push(`More pages: rerun with --page-token ${payload["nextPageToken"]}`);
        }
        if (typeof payload["totalResultsCount"] === "string")
            out["total_results_count"] = numericString(payload["totalResultsCount"]);
        const partial = partialFailures(payload);
        if (partial.length > 0) {
            out["partial_failure_count"] = partial.length;
            out["partial_failures"] = partial.slice(0, 20).map((f) => ({
                ...(f.field ? { field: f.field } : {}),
                code: f.code,
                message: redact(f.message, ctx.config.secrets).slice(0, 200),
            }));
            help.push(`${partial.length} operation(s) failed; the others were applied (partialFailure)`);
        }
    }
    else if (payload !== undefined && Object.keys(payload).length === 0) {
        out["result"] = method.write && !inputs.dryRun ? `${method.m} applied (empty response)` : `${method.m} returned no data`;
    }
    else if (payload !== undefined) {
        const { value, truncated } = truncateDeep(clean(payload), 300, !view.full);
        out[method.m] = value;
        if (truncated > 0)
            help.push(`${truncated} long string(s) truncated; rerun with --full for complete text`);
    }
    else {
        out["result"] = typeof body === "string" ? body.slice(0, 500) : `${method.m} returned no data`;
    }
    if (inputs.dryRun)
        out["dry_run"] = "valid (nothing committed)";
    if (inputs.dryRun && method.write)
        help.unshift("Commit: rerun with --confirm (omit --dry-run)");
    const gaql = GAQL_RESOURCE_OF[resource.r];
    if (method.write && !inputs.dryRun && gaql !== undefined) {
        help.unshift(`Verify: \`google-ads-axi search --resource ${gaql} --fields ${gaql}.resource_name --limit 20\``);
    }
    if (method.validate && method.write && !inputs.dryRun)
        help.push(`Validate before committing next time: add --dry-run (no --confirm needed)`);
    if (method.write && !inputs.dryRun && gaql === undefined && resource.r !== "googleAds") {
        help.push(`Read ${resource.r} back: \`google-ads-axi fields resources\` lists queryable resources, then \`google-ads-axi search\``);
    }
    help.push(`Run \`google-ads-axi ${resource.r} --help\` for other verbs and request fields`);
    out["help"] = help;
    return renderResult(out, view.json);
}
export function resourceCommand(resource) {
    const commandPathBase = `google-ads-axi ${resource.r}`;
    return async (args, ctx) => {
        const verbArg = args[0];
        if (isHelpArg(verbArg)) {
            return resourceHelp(resource);
        }
        const method = resolveVerb(resource, verbArg);
        if (method === undefined) {
            throw new AxiError(`${commandPathBase}: unknown verb "${verbArg}"`, "VALIDATION_ERROR", [
                `Verbs for ${resource.r}: ${verbSuggestions(resource)}`,
                `Run \`${commandPathBase} --help\` for flags and request fields`,
            ]);
        }
        return runMethod(args.slice(1), ctx, resource, method);
    };
}
/** Parse the flags after the verb and execute one method (generic command and curated pass-through). */
export async function runMethod(args, ctx, resource, method) {
    const commandPath = `google-ads-axi ${resource.r} ${method.m}`;
    if (args[0] !== undefined && isHelpArg(args[0]))
        return verbHelp(resource, method);
    const { values, positionals } = parseFlags(args, commandPath, GENERIC_FLAGS);
    const ids = [...positionals.map((p) => p.trim()), ...stringList(values, "id")].filter((p) => p.length > 0);
    const needsId = method.params.some((p) => p.n !== "customerId");
    if (!needsId && ids.length > 0) {
        throw new AxiError(`${commandPath}: unexpected argument${ids.length > 1 ? "s" : ""}: ${ids.join(" ")}`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    const body = jsonObjectFlag(values, "body", commandPath);
    const operations = jsonArrayFlag(values, "operations", commandPath);
    const sets = parseSets(values);
    const pageSize = optionalInt(values, "page-size", { min: 1, max: 10_000 });
    const pageToken = stringOf(values, "page-token");
    if ((pageSize !== undefined || pageToken !== undefined) && !acceptsPaging(method)) {
        throw new AxiError(`${commandPath}: --page-token/--page-size need a paged verb`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
    }
    const dryRun = values["dry-run"] === true;
    const view = viewOptions(values, ctx, commandPath);
    requireAuth(ctx, commandPath);
    const customer = method.params.some((p) => p.n === "customerId") ? await customerFrom(values, ctx, commandPath) : undefined;
    const inputs = { customer: customer?.id, ids, body, sets, operations, dryRun, pageToken, pageSize };
    return executeMethod(ctx, resource, method, inputs, { ...view, confirmed: values["confirm"] === true });
}
