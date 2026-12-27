import { AxiError } from "axi-sdk-js";

/**
 * Google Ads Query Language helpers: structured query building (the MCP's
 * fields / conditions / orderings / limit shape), LIMIT insertion, local
 * validation, and PII-safe echoing of query text in errors.
 */

export const GRAMMAR_URL = "https://developers.google.com/google-ads/api/docs/query/grammar";
export const FIELDS_URL = "https://developers.google.com/google-ads/api/fields/latest/overview";

/** `omit_unselected_resource_names` trims resource names the query did not select. */
export const OMIT_UNSELECTED = "PARAMETERS omit_unselected_resource_names=true";

export interface GaqlParts {
  resource: string;
  fields: string[];
  /** WHERE conditions, ANDed. */
  where?: string[];
  orderBy?: string[];
  limit?: number;
  /** Append `PARAMETERS omit_unselected_resource_names=true` (the MCP default). */
  omitUnselectedResourceNames?: boolean;
}

export function buildGaql(parts: GaqlParts): string {
  const clauses = [`SELECT ${parts.fields.join(",")} FROM ${parts.resource}`];
  if (parts.where !== undefined && parts.where.length > 0) clauses.push(`WHERE ${parts.where.join(" AND ")}`);
  if (parts.orderBy !== undefined && parts.orderBy.length > 0) clauses.push(`ORDER BY ${parts.orderBy.join(",")}`);
  if (parts.limit !== undefined) clauses.push(`LIMIT ${parts.limit}`);
  const query = clauses.join(" ");
  return parts.omitUnselectedResourceNames === false ? query : `${query} ${OMIT_UNSELECTED}`;
}

/** Add or replace a LIMIT clause; keeps any trailing PARAMETERS clause last. */
export function withLimit(query: string, limit: number | undefined): string {
  const trimmed = query.trim().replace(/;+\s*$/, "");
  if (limit === undefined) return trimmed;
  const parameters = trimmed.match(/\s+PARAMETERS\b[\s\S]*$/i)?.[0] ?? "";
  const body = parameters.length > 0 ? trimmed.slice(0, trimmed.length - parameters.length) : trimmed;
  const withoutLimit = body.replace(/\s+LIMIT\s+\d+\s*$/i, "");
  return `${withoutLimit} LIMIT ${limit}${parameters}`;
}

export function hasLimit(query: string): boolean {
  return /\bLIMIT\s+\d+\b/i.test(query);
}

/** Local, pre-network sanity checks: shape only, never semantics. */
export function validateGaql(query: string, commandPath: string): void {
  const trimmed = query.trim();
  if (trimmed.length === 0) {
    throw new AxiError(`${commandPath}: --query is empty`, "VALIDATION_ERROR", [`Grammar: ${GRAMMAR_URL}`]);
  }
  if (!/^(SELECT|select)\b/.test(trimmed)) {
    throw new AxiError(`${commandPath}: GAQL must start with SELECT`, "VALIDATION_ERROR", [
      `Example: SELECT campaign.id, campaign.name FROM campaign LIMIT 10`,
      `Grammar: ${GRAMMAR_URL}`,
    ]);
  }
  if (!/\bFROM\s+[\w.]+/i.test(trimmed)) {
    throw new AxiError(`${commandPath}: GAQL needs a FROM <resource> clause`, "VALIDATION_ERROR", [
      `List queryable resources with \`google-ads-axi fields resources\``,
      `Grammar: ${GRAMMAR_URL}`,
    ]);
  }
  if (/;\s*\S/.test(trimmed)) {
    throw new AxiError(`${commandPath}: only one statement per query (remove the ';')`, "VALIDATION_ERROR");
  }
  if (trimmed.length > 100_000) {
    throw new AxiError(`${commandPath}: query is too long (${trimmed.length} chars)`, "VALIDATION_ERROR");
  }
}

/** Field names from the FROM resource: `campaign` -> campaign.*, with a dot prefix. */
export function resourceFieldPrefix(resource: string): string {
  return resource.includes(".") ? resource : resource;
}

const SENSITIVE_FIELD =
  /\b(email_address|inviter_user_email_address|user_email|request_user_email|phone_number|consumer_name|message_details\.text|first_name|last_name|given_name|family_name|street_address|postal_code|hashed_[a-z_]+|mobile_id|third_party_user_id|user_list\b|offline_user_data|customer_match|conversion_action\.attribute_for_sitelink|call_conversions?|keywords\.text|ad_group_criterion\.keyword\.text|campaign_criterion\.keyword\.text|shared_criterion\.keyword\.text)/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const QUOTED = /'([^'\\]*(?:\\.[^'\\]*)*)'|"([^"\\]*(?:\\.[^"\\]*)*)"/g;

/**
 * Make a GAQL string safe to echo in errors/help: quoted literals are masked
 * when the query touches PII-shaped fields (Customer Match, conversion
 * uploads), and email addresses are always masked.
 */
export function redactGaql(text: string, maxLength = 600): string {
  let working = text;
  if (SENSITIVE_FIELD.test(working)) {
    working = working.replace(QUOTED, (match) => (match.startsWith("'") ? "'REDACTED'" : '"REDACTED"'));
  }
  working = working.replace(EMAIL, "***@***");
  if (working.length > maxLength) {
    return `${working.slice(0, maxLength)}...[truncated ${working.length - maxLength} chars]`;
  }
  return working;
}

/** Split a comma list of GAQL field names, trimming and dropping empties. */
export function fieldList(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts.flatMap((part) => part.split(",")).map((item) => item.trim()).filter((item) => item.length > 0);
}

/** Validate field names look like `resource.field` paths (lower snake_case segments). */
export function validateFieldNames(fields: string[], commandPath: string): void {
  for (const field of fields) {
    if (!/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(field)) {
      throw new AxiError(`${commandPath}: field "${field}" must be a full dotted name such as campaign.id or metrics.clicks`, "VALIDATION_ERROR", [
        `Wildcards and partial names are not allowed; look up names with \`google-ads-axi fields <resource>\``,
      ]);
    }
  }
}

/** Validate a FROM resource name (lower snake_case). */
export function validateResourceName(resource: string, commandPath: string): void {
  if (!/^[a-z][a-z0-9_]*$/.test(resource)) {
    throw new AxiError(`${commandPath}: --resource "${resource}" must be a GAQL resource name such as campaign or ad_group_criterion`, "VALIDATION_ERROR", [
      `List them with \`google-ads-axi fields resources\``,
    ]);
  }
}
