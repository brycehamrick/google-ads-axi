import { AxiError } from "axi-sdk-js";

/**
 * Google Ads identifiers: customer ids (digits, hyphens tolerated), numeric
 * entity ids, and resource names (`customers/{id}/{collection}/{id}`).
 * Everything here is validation-only - no network.
 */

/** Google Ads API enforces a 5,000-operation ceiling per Mutate*Request. */
export const MAX_BATCH_SIZE = 5000;

const NUMERIC_ID = /^\d+$/;

/** Strip every non-digit (the API accepts `123-456-7890` only after cleaning). */
export function cleanCustomerId(raw: string | number | undefined | null): string {
  if (raw === undefined || raw === null) return "";
  return String(raw).replace(/\D/g, "");
}

/** Customer id that must contain at least one digit. */
export function requireCustomerId(raw: string | number | undefined | null, field: string, commandPath: string): string {
  const cleaned = cleanCustomerId(raw);
  if (cleaned.length === 0) {
    throw new AxiError(`${commandPath}: --${field} must contain digits (customer id, e.g. 1234567890 or 123-456-7890)`, "VALIDATION_ERROR", [
      `Find ids with \`google-ads-axi customers list\``,
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  if (cleaned.length > 15) {
    throw new AxiError(`${commandPath}: --${field} has too many digits: ${String(raw).slice(0, 40)}`, "VALIDATION_ERROR");
  }
  return cleaned;
}

/**
 * Strict numeric entity id (campaign, ad group, label, criterion, ...).
 * Rejects booleans, empty strings, composite ids, and arbitrary characters so
 * malformed resource names and GAQL injection never reach the API.
 */
export function validateNumericId(value: unknown, field: string): string {
  if (typeof value === "boolean") {
    throw new AxiError(`'${field}' must be a numeric ID, not a boolean`, "VALIDATION_ERROR");
  }
  const cleaned = String(value ?? "").trim();
  if (cleaned.length === 0 || !NUMERIC_ID.test(cleaned)) {
    if (cleaned.includes("~")) {
      throw new AxiError(`'${field}' value '${cleaned}' must be a single numeric ID without '~' (pass full resource names via --resource-names instead)`, "VALIDATION_ERROR");
    }
    throw new AxiError(`'${field}' value '${cleaned}' must contain only digits`, "VALIDATION_ERROR");
  }
  return cleaned;
}

/** Non-empty, duplicate-free list of strictly numeric ids, capped at MAX_BATCH_SIZE. */
export function validateNumericIdList(values: readonly unknown[] | undefined, field: string): string[] {
  if (values === undefined || values.length === 0) {
    throw new AxiError(`'${field}' must be a non-empty list`, "VALIDATION_ERROR", [`Run \`google-ads-axi --help\` for usage`]);
  }
  if (values.length > MAX_BATCH_SIZE) {
    throw new AxiError(`'${field}' exceeds maximum batch size of ${MAX_BATCH_SIZE} items`, "VALIDATION_ERROR");
  }
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const item of values) {
    const id = validateNumericId(item, field);
    if (seen.has(id)) {
      throw new AxiError(`Duplicate ID '${id}' in '${field}'`, "VALIDATION_ERROR");
    }
    seen.add(id);
    cleaned.push(id);
  }
  return cleaned;
}

/** Last path segment of a resource name; bare ids pass through. */
export function extractId(resourceName: string | undefined): string {
  if (resourceName === undefined || resourceName.length === 0) return "";
  return resourceName.includes("/") ? (resourceName.split("/").pop() ?? resourceName) : resourceName;
}

export function isResourceName(value: string): boolean {
  return value.includes("/");
}

/** `customers/{customer}/{collection}/{id}` */
export function resourceName(customerId: string, collection: string, id: string): string {
  return `customers/${customerId}/${collection}/${id}`;
}

/** Accept an id or a full resource name; returns the full name. */
export function expandName(customerId: string, collection: string, idOrName: string, field: string): string {
  const value = idOrName.trim();
  if (value.length === 0) {
    throw new AxiError(`'${field}' must not be empty`, "VALIDATION_ERROR");
  }
  if (isResourceName(value)) return value;
  return resourceName(customerId, collection, validateNumericId(value, field));
}

/**
 * Validate composite criterion resource names for a customer and level prefix.
 * Returns `(resource_name, parent_id, criterion_id)` tuples.
 */
export function validateCriterionResourceNames(
  values: readonly string[] | undefined,
  customerId: string,
  resourcePrefix: string,
  expectedParentId?: string,
): Array<[string, string, string]> {
  if (values === undefined || values.length === 0) {
    throw new AxiError(`'--resource-names' must be a non-empty list`, "VALIDATION_ERROR");
  }
  if (values.length > MAX_BATCH_SIZE) {
    throw new AxiError(`'--resource-names' exceeds maximum batch size of ${MAX_BATCH_SIZE} items`, "VALIDATION_ERROR");
  }
  const pattern = new RegExp(`^customers/${customerId}/${resourcePrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/(\\d+)~(\\d+)$`);
  const parsed: Array<[string, string, string]> = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const rn = raw.trim();
    const match = pattern.exec(rn);
    if (match === null) {
      throw new AxiError(
        `Invalid criterion resource name '${raw}'. Expected format 'customers/${customerId}/${resourcePrefix}/{parent_id}~{criterion_id}'`,
        "VALIDATION_ERROR",
      );
    }
    const parentId = match[1] ?? "";
    const criterionId = match[2] ?? "";
    if (expectedParentId !== undefined && parentId !== expectedParentId) {
      throw new AxiError(
        `Resource name '${rn}' belongs to parent ID '${parentId}', which does not match --target ${expectedParentId}`,
        "VALIDATION_ERROR",
      );
    }
    if (seen.has(rn)) {
      throw new AxiError(`Duplicate resource name '${rn}' in '--resource-names'`, "VALIDATION_ERROR");
    }
    seen.add(rn);
    parsed.push([rn, parentId, criterionId]);
  }
  return parsed;
}

/** Shared set names are capped at 255 UTF-8 bytes by the API. */
export function validateSharedSetName(name: string): string {
  const cleaned = name.trim();
  if (cleaned.length === 0) {
    throw new AxiError(`'--name' must be a non-empty string`, "VALIDATION_ERROR");
  }
  if (Buffer.byteLength(cleaned, "utf8") > 255) {
    throw new AxiError(`'--name' exceeds the Google Ads limit of 255 UTF-8 bytes`, "VALIDATION_ERROR");
  }
  return cleaned;
}

/** Resource-name-ish validation for ids passed to attach/detach: digits or `a~b` composites. */
export function validateCompositeId(value: string, field: string): string {
  const cleaned = value.trim();
  if (!/^\d+(~\d+)?$/.test(cleaned)) {
    throw new AxiError(`'${field}' must be a numeric id or '{a}~{b}' composite, got '${value}'`, "VALIDATION_ERROR");
  }
  return cleaned;
}

export function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
