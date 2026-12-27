import { AxiError } from "axi-sdk-js";
import type { AxiRenderable } from "../lib/output.js";
import { renderResult } from "../lib/output.js";
import { forbidExtraPositionals, optionalInt, parseFlags, requirePositional, type FlagDefinition } from "../lib/args.js";
import { requireAuth } from "../lib/auth.js";
import { asRecord, asRecords } from "../api/client.js";
import { asStringArray, compactDeep } from "../lib/coerce.js";
import type { CommandContext } from "../context.js";
import { COMMON_FLAGS, callOptions, viewOptions, type CallView } from "../engine/flags.js";
import { FIELDS_URL } from "../lib/gaql.js";

export const FIELDS_HELP = `google-ads-axi fields - queryable field metadata (GoogleAdsFieldService)

usage:
  fields <resource>              selectable / filterable / sortable attributes, metrics, and segments
  fields resources              every queryable resource (category = RESOURCE)
  fields search --query "<q>"   raw field query, e.g. "SELECT name, category WHERE name LIKE 'campaign.%'"
  fields get <name>             one field, e.g. metrics.clicks (type, enum values, compatible resources)

flags:
  --describe         one table of {name, type, select, filter, sort} instead of name lists
  --prefix <text>    only names containing text (with <resource> or resources)
  --limit <n>        max fields listed (default 2000)
  --json / --full

Use this before every query: never guess field names. The lists come from the
API's own metadata, so they match the version this CLI targets.

examples:
  google-ads-axi fields campaign
  google-ads-axi fields ad_group --describe
  google-ads-axi fields metrics --prefix conversions
  google-ads-axi fields get metrics.conversions_value
  google-ads-axi fields search --query "SELECT name, data_type WHERE name LIKE 'segments.%' AND category = 'SEGMENT'"
reference: ${FIELDS_URL}`;

const FLAGS: Record<string, FlagDefinition> = {
  ...COMMON_FLAGS,
  describe: { type: "boolean" },
  prefix: { type: "string" },
  limit: { type: "string" },
  query: { type: "string" },
};

export interface FieldInfo {
  name: string;
  category: string;
  selectable: boolean;
  filterable: boolean;
  sortable: boolean;
  dataType: string;
  isRepeated: boolean;
  enumValues: string[];
}

/** Only the call-shaping part of the view is needed for metadata lookups. */
type FieldView = CallView;

function fieldOf(record: Record<string, unknown>): FieldInfo {
  return {
    name: String(record["name"] ?? ""),
    category: String(record["category"] ?? ""),
    selectable: record["selectable"] === true,
    filterable: record["filterable"] === true,
    sortable: record["sortable"] === true,
    dataType: String(record["dataType"] ?? ""),
    isRepeated: record["isRepeated"] === true,
    enumValues: asStringArray(record["enumValues"]),
  };
}

/** Page through googleAdsFields:search until exhausted (capped). */
export async function searchFields(ctx: CommandContext, query: string, view: FieldView, cap = 5000): Promise<FieldInfo[]> {
  const fields: FieldInfo[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 50; page++) {
    const response = await ctx.client.request(
      "POST",
      "googleAdsFields:search",
      { query, pageSize: 1000, ...(pageToken !== undefined ? { pageToken } : {}) },
      { ...callOptions(view, "google-ads-axi fields"), timeoutMs: Math.max(view.timeoutMs, 30_000) },
    );
    const payload = asRecord(response.body);
    const results = asRecords(payload?.["results"]);
    for (const row of results) fields.push(fieldOf(row));
    const next = typeof payload?.["nextPageToken"] === "string" ? (payload["nextPageToken"] as string) : undefined;
    if (next === undefined || next.length === 0 || results.length === 0 || fields.length >= cap) break;
    pageToken = next;
  }
  return fields;
}

/** The MCP's get_resource_metadata: attributes (category-filtered, with fallback) + compatible metrics/segments. */
export async function resourceFields(ctx: CommandContext, resource: string, view: FieldView): Promise<FieldInfo[]> {
  let attributes: FieldInfo[];
  try {
    attributes = await searchFields(ctx, `SELECT name, category, selectable, filterable, sortable, data_type, is_repeated WHERE name LIKE '${resource}.%' AND category = 'ATTRIBUTE'`, view);
  } catch (error) {
    if (!(error instanceof AxiError) || error.code !== "VALIDATION_ERROR") throw error;
    attributes = (await searchFields(ctx, `SELECT name, category, selectable, filterable, sortable, data_type, is_repeated WHERE name LIKE '${resource}.%'`, view)).filter((f) =>
      f.name.startsWith(`${resource}.`),
    );
  }
  const compatible = await searchFields(ctx, `SELECT name, category, selectable, filterable, sortable, data_type, is_repeated WHERE selectable_with CONTAINS ANY('${resource}')`, view);
  const seen = new Set(attributes.map((f) => f.name));
  return [...attributes, ...compatible.filter((f) => !seen.has(f.name))];
}

function groupBy(fields: FieldInfo[], prefix: string): FieldInfo[] {
  return fields.filter((f) => f.selectable && f.name.startsWith(prefix)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function fieldsCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const commandPath = "google-ads-axi fields";
  const sub = args[0];
  if (sub === undefined || sub === "help") return FIELDS_HELP;
  const rest = args.slice(1);
  const { values, positionals } = parseFlags(rest, `${commandPath} ${sub}`, FLAGS);
  const view = viewOptions(values, ctx, commandPath);
  const limit = optionalInt(values, "limit", { min: 1, max: 5000 }) ?? 2000;
  const prefix = typeof values["prefix"] === "string" && values["prefix"].length > 0 ? values["prefix"] : undefined;
  requireAuth(ctx, commandPath);

  if (sub === "search") {
    const query = typeof values["query"] === "string" ? values["query"] : undefined;
    if (query === undefined || query.trim().length === 0) {
      throw new AxiError(`${commandPath} search: --query is required`, "VALIDATION_ERROR", [`Example: --query "SELECT name, category WHERE name LIKE 'campaign.%'"`]);
    }
    if (!/^\s*SELECT\b/i.test(query)) {
      throw new AxiError(`${commandPath} search: --query must start with SELECT`, "VALIDATION_ERROR", [`Reference: ${FIELDS_URL}`]);
    }
    const fields = (await searchFields(ctx, query, view)).slice(0, limit);
    return renderResult(
      {
        count: fields.length,
        ...(fields.length === 0 ? { result: "0 fields matched the query" } : {}),
        fields: fields.map((f) => ({ name: f.name, category: f.category.toLowerCase(), type: f.dataType, filter: f.filterable || undefined, sort: f.sortable || undefined })),
        help: [`Details: \`google-ads-axi fields get <name>\``, `Use them: \`google-ads-axi search --resource <resource> --fields <name,...>\``],
      },
      view.json,
    );
  }

  if (sub === "get") {
    const name = requirePositional(positionals, 0, "name", `${commandPath} get`);
    forbidExtraPositionals(positionals, 1, `${commandPath} get`);
    if (!/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(name)) {
      throw new AxiError(`${commandPath} get: field names look like campaign.id or metrics.clicks`, "VALIDATION_ERROR", [`Run \`${commandPath} <resource>\` to list names`]);
    }
    const response = await ctx.client.request("GET", `googleAdsFields/${encodeURIComponent(name)}`, undefined, callOptions(view, `${commandPath} get`));
    const payload = asRecord(response.body);
    if (payload === undefined) {
      return { result: `${name} returned no data` };
    }
    const out: Record<string, unknown> = {
      name: payload["name"],
      category: String(payload["category"] ?? "").toLowerCase(),
      type: payload["dataType"],
      ...(Array.isArray(payload["enumValues"]) && payload["enumValues"].length > 0 ? { enum_values: payload["enumValues"] } : {}),
      capabilities: {
        selectable: payload["selectable"] === true,
        filterable: payload["filterable"] === true,
        sortable: payload["sortable"] === true,
        repeated: payload["isRepeated"] === true,
      },
    };
    if (Array.isArray(payload["attributeResources"]) && payload["attributeResources"].length > 0) out["attribute_resources"] = payload["attributeResources"];
    const segments = asStringArray(payload["segments"]);
    const metrics = asStringArray(payload["metrics"]);
    if (segments.length > 0) out["segments_count"] = segments.length;
    if (metrics.length > 0) out["metrics_count"] = metrics.length;
    const selectableWith = asStringArray(payload["selectableWith"]);
    if (selectableWith.length > 0) {
      out["selectable_with_count"] = selectableWith.length;
      out["selectable_with"] = view.full ? selectableWith : selectableWith.slice(0, 30);
    }
    out["help"] = [
      `Query it: \`google-ads-axi search --resource ${name.split(".")[0] ?? "<resource>"} --fields ${name}\``,
      `All fields of a resource: \`google-ads-axi fields <resource>\``,
    ];
    return renderResult(out, view.json);
  }

  if (sub === "resources") {
    const fields = (await searchFields(ctx, "SELECT name, category WHERE category = 'RESOURCE'", view)).slice(0, limit);
    const names = fields.map((f) => f.name).filter((name) => prefix === undefined || name.includes(prefix)).sort();
    return renderResult(
      {
        count: names.length,
        ...(names.length === 0 ? { result: "0 resources matched" } : { resources: names }),
        help: [
          `Fields of one: \`google-ads-axi fields ${names[0] ?? "campaign"}\``,
          `Query one: \`google-ads-axi search --resource ${names[0] ?? "campaign"} --fields ${names[0] ?? "campaign"}.id --limit 5\``,
        ],
      },
      view.json,
    );
  }

  // fields <resource>
  const resource = sub;
  if (!/^[a-z][a-z0-9_]*$/.test(resource)) {
    throw new AxiError(`${commandPath}: "${resource}" must be a GAQL resource name (lowercase, underscores)`, "VALIDATION_ERROR", [
      `List resources with \`google-ads-axi fields resources\``,
    ]);
  }
  const all = await resourceFields(ctx, resource, view);
  const filtered = prefix === undefined ? all : all.filter((f) => f.name.includes(prefix));
  const attributes = groupBy(filtered, `${resource}.`).slice(0, limit);
  const metrics = groupBy(filtered, "metrics.").slice(0, limit);
  const segments = groupBy(filtered, "segments.").slice(0, limit);
  const listed = [...attributes, ...metrics, ...segments];
  const notFilterable = listed.filter((f) => !f.filterable).map((f) => f.name);
  const notSortable = listed.filter((f) => !f.sortable).map((f) => f.name);

  if (view.json) {
    return JSON.stringify({ resource, attributes, metrics, segments, not_filterable: notFilterable, not_sortable: notSortable }, null, 2);
  }
  const out: Record<string, unknown> = { resource };
  if (listed.length === 0) {
    out["result"] = `0 fields found for ${resource} - is it a queryable resource?`;
    out["help"] = [`Run \`google-ads-axi fields resources\` to list queryable resources`];
    return out;
  }
  out["counts"] = { attributes: attributes.length, metrics: metrics.length, segments: segments.length };
  if (values["describe"] === true) {
    out["fields"] = compactDeep(
      listed.map((f) => ({
        name: f.name,
        type: f.dataType,
        filter: f.filterable ? undefined : false,
        sort: f.sortable ? undefined : false,
        ...(f.isRepeated ? { repeated: true } : {}),
      })),
    );
  } else {
    if (attributes.length > 0) out["attributes"] = attributes.map((f) => f.name);
    if (metrics.length > 0) out["metrics"] = metrics.map((f) => f.name);
    if (segments.length > 0) out["segments"] = segments.map((f) => f.name);
    if (notFilterable.length > 0) out["not_filterable"] = notFilterable;
    if (notSortable.length > 0) out["not_sortable"] = notSortable;
  }
  out["help"] = [
    `Query: \`google-ads-axi search --resource ${resource} --fields ${attributes[0]?.name ?? `${resource}.id`},${metrics[0]?.name ?? `${resource}.id`} --limit 10\``,
    `One field's type and compatible resources: \`google-ads-axi fields get ${metrics[0]?.name ?? `${resource}.id`}\``,
    ...(values["describe"] === true ? [] : [`Types per field: rerun with --describe`]),
  ];
  return out;
}
