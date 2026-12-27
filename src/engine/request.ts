import { AxiError } from "axi-sdk-js";
import type { CatalogMethod, CatalogResource } from "./catalog.js";import { normalizeKey, placeholdersOf, snakeToCamel, templateCollectionBefore } from "./catalog.js";

/**
 * Turn parsed flags into the REST path + request body for one catalog method:
 * path bindings (customer id, item ids expanded to resource names), the
 * request message from --body / --set / --operations, dry-run, and paging.
 * Every unknown field is rejected locally before any network call.
 */

export interface GenericInputs {
  customer?: string;
  /** Positional ids / --id values for item-bound verbs. */
  ids: string[];
  body?: Record<string, unknown>;
  /** --set k=v pairs (values already JSON-typed). */
  sets: Record<string, unknown>;
  /** --operations <json-array>. */
  operations?: unknown[];
  dryRun: boolean;
  pageToken?: string;
  pageSize?: number;
}

export interface BuiltRequest {
  path: string;
  body: unknown;
}

export function requestFieldIndex(method: CatalogMethod): Map<string, string> {
  const index = new Map<string, string>();
  for (const field of method.f) {
    index.set(field.n, field.n);
    index.set(normalizeKey(field.n), field.n);
  }
  return index;
}

/** Canonical camelCase field name, or undefined when the request has no such field. */
export function resolveFieldName(method: CatalogMethod, raw: string): string | undefined {
  const camel = snakeToCamel(raw.trim());
  const index = requestFieldIndex(method);
  return index.get(camel) ?? index.get(normalizeKey(camel));
}

export function buildRequest(method: CatalogMethod, inputs: GenericInputs, commandPath: string): BuiltRequest {
  // 1. Path: substitute placeholders in order with the method's path params.
  const placeholders = placeholdersOf(method);
  if (placeholders.length !== method.params.length) {
    throw new Error(`internal: ${method.id} has ${placeholders.length} placeholders but ${method.params.length} params`);
  }
  let path = method.p;
  const used = new Set<string>();
  method.params.forEach((param, index) => {
    const placeholder = placeholders[index] ?? "";
    let value: string | undefined;
    if (param.n === "customerId") {
      value = inputs.customer;
      if (value === undefined) {
        throw new AxiError(`${commandPath}: --customer <id> is required (or set GOOGLE_ADS_CUSTOMER_ID)`, "VALIDATION_ERROR", [
          `Run \`google-ads-axi customers list\` to see accessible accounts`,
        ]);
      }
    } else {
      value = (inputs.ids.find((id) => !used.has(id)) ?? (typeof inputs.sets[param.n] === "string" ? (inputs.sets[param.n] as string) : undefined))?.trim();
      if (value === undefined || value.length === 0) {
        throw new AxiError(`${commandPath}: missing <id> for ${param.n} (pass it as a positional argument or --id)`, "VALIDATION_ERROR", [
          `Expected ${param.full ? `a ${templateCollectionBefore(method, placeholder) ?? "resource"} id or full resource name` : "an id"}`,
          `Run \`${commandPath} --help\` for usage`,
        ]);
      }
      if (value !== undefined) used.add(value);
      if (param.full && value !== undefined && !value.includes("/")) {
        const collection = param.c ?? templateCollectionBefore(method, placeholder);
        if (collection === undefined) {
          throw new AxiError(`${commandPath}: ${param.n} must be a full resource name`, "VALIDATION_ERROR");
        }
        value = `customers/${inputs.customer ?? ""}/${collection}/${value}`;
      } else if (param.full === false && param.n !== "customerId" && value !== undefined && !/^\d+$/.test(value) && method.params.length === 2) {
        // selectedIncentiveId-style bare ids must be numeric.
        throw new AxiError(`${commandPath}: ${param.n} must be a numeric id, got '${value}'`, "VALIDATION_ERROR");
      }
    }
    // The flatPath placeholders are single segments: a full resource name contributes its id.
    const segment = value !== undefined && value.includes("/") && !/^[a-z]+\.[a-z0-9_]+$/i.test(value) ? (value.split("/").pop() ?? value) : value;
    if (segment !== undefined) path = path.replace(`{${placeholder}}`, encodeURIComponent(segment));
  });

  // 2. Body.
  const body: Record<string, unknown> = {};
  const pathFields = new Set(method.params.map((p) => p.n));
  const assign = (rawKey: string, value: unknown, origin: string): void => {
    const key = resolveFieldName(method, rawKey);
    if (key === undefined) {
      const camel = snakeToCamel(rawKey.trim());
      // customerId is a path parameter everywhere (and absent from param-less verbs): never an error.
      if (pathFields.has(camel) || pathFields.has(rawKey.trim()) || camel === "customerId" || rawKey.trim() === "customer_id") return;
      throw new AxiError(`${commandPath}: ${origin} "${rawKey}" is not a field of ${method.req ?? "this request"}`, "VALIDATION_ERROR", [
        `Settable fields: ${method.f.map((f) => `${f.n} (${f.t})`).join(", ") || "(none - this verb takes no body)"}`,
        `Run \`${commandPath} --help\` for the request shape`,
      ]);
    }
    body[key] = value;
  };
  for (const [key, value] of Object.entries(inputs.body ?? {})) assign(key, value, "--body field");
  for (const [key, value] of Object.entries(inputs.sets)) {
    if (pathFields.has(key) || pathFields.has(snakeToCamel(key))) continue;
    assign(key, value, "--set field");
  }
  if (inputs.operations !== undefined) {
    const key = resolveFieldName(method, "operations");
    if (key === undefined) {
      throw new AxiError(`${commandPath}: --operations is not valid for this verb (use --body)`, "VALIDATION_ERROR", [
        `Settable fields: ${method.f.map((f) => f.n).join(", ") || "(none)"}`,
      ]);
    }
    body[key] = inputs.operations;
  }
  if (inputs.dryRun) {
    if (method.validate !== true) {
      throw new AxiError(`${commandPath}: --dry-run needs a request with validateOnly; this verb does not support it`, "VALIDATION_ERROR", [
        "Mutate* requests support --dry-run; for other verbs omit the flag (read-like verbs never need --confirm)",
      ]);
    }
    body["validateOnly"] = true;
  }
  // Paging: request fields on POST search verbs, query string on GET list verbs.
  const search = new URLSearchParams();
  if (inputs.pageToken !== undefined) {
    if (pagingInQuery(method)) search.set("pageToken", inputs.pageToken);
    else if (pagingInBody(method)) body["pageToken"] = inputs.pageToken;
  }
  if (inputs.pageSize !== undefined) {
    if (pagingInQuery(method) && (method.q?.includes("pageSize") ?? false)) search.set("pageSize", String(inputs.pageSize));
    else if (pagingInBody(method) && method.f.some((f) => f.n === "pageSize")) body["pageSize"] = inputs.pageSize;
  }
  return { path: search.size > 0 ? `${path}?${search.toString()}` : path, body };
}

/** Paging travels in the query string on GET list verbs (campaignDrafts.listAsyncErrors). */
export function pagingInQuery(method: CatalogMethod): boolean {
  return method.h === "GET" && (method.q?.includes("pageToken") ?? false);
}

function pagingInBody(method: CatalogMethod): boolean {
  return method.f.some((f) => f.n === "pageToken");
}

/** True when --page-token / --page-size mean something for this verb. */
export function acceptsPaging(method: CatalogMethod): boolean {
  return pagingInQuery(method) || pagingInBody(method);
}

export function previewOf(resource: CatalogResource, method: CatalogMethod, built: BuiltRequest, dryRun: boolean): string {
  const body = built.body as Record<string, unknown> | undefined;
  const summary = JSON.stringify(body ?? {});
  const clipped = summary.length > 160 ? `${summary.slice(0, 159)}\u2026` : summary;
  return `${method.m} ${resource.r}${dryRun ? " (dry run)" : ""} in customers/${built.path.includes("customers/") ? (built.path.split("customers/")[1]?.split("/")[0] ?? "") : "(no customer)"} with ${clipped}`;
}
