import { AxiError } from "axi-sdk-js";
import { redact } from "../lib/env.js";

/**
 * Translate Google Ads REST error envelopes (google.rpc.Status with a
 * GoogleAdsFailure detail) into structured AxiErrors with actionable help.
 * Never let raw payloads or stack traces leak; every message passes through
 * redact().
 */

export interface GoogleAdsFailure {
  /** Flattened error code, e.g. campaign_error.DUPLICATE_CAMPAIGN_NAME. */
  code: string;
  message: string;
  /** Field path such as operations[0].create.name, when reported. */
  field?: string;
  /** Offending value, when reported. */
  trigger?: string;
}

export interface ParsedErrorBody {
  status?: string;
  message?: string;
  requestId?: string;
  failures: GoogleAdsFailure[];
  /** google.rpc.ErrorInfo reason (DEVELOPER_TOKEN_PERMISSION_DENIED ...). */
  reason?: string;
  domain?: string;
}

type Json = Record<string, unknown>;

const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const snake = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

function oneofValue(errorCode: unknown): string | undefined {
  if (typeof errorCode === "string") return errorCode;
  if (!isRecord(errorCode)) return undefined;
  for (const [field, value] of Object.entries(errorCode)) {
    if (typeof value === "string") return `${snake(field)}.${value}`;
    if (isRecord(value)) {
      const inner = oneofValue(value);
      if (inner !== undefined) return `${snake(field)}.${inner}`;
    }
  }
  return undefined;
}

function triggerOf(trigger: unknown): string | undefined {
  if (trigger === undefined || trigger === null) return undefined;
  if (typeof trigger === "string" || typeof trigger === "number" || typeof trigger === "boolean") return String(trigger);
  if (!isRecord(trigger)) return undefined;
  for (const value of Object.values(trigger)) {
    if (typeof value === "string" || typeof value === "number") return String(value);
  }
  return undefined;
}

function locationOf(location: unknown): string | undefined {
  if (!isRecord(location)) return undefined;
  const elements = Array.isArray(location["fieldPathElements"]) ? (location["fieldPathElements"] as unknown[]) : [];
  const parts: string[] = [];
  for (const element of elements) {
    if (!isRecord(element)) continue;
    const name = element["fieldName"];
    if (typeof name !== "string") continue;
    const index = element["index"];
    parts.push(typeof index === "number" ? `${name}[${index}]` : typeof index === "string" && /^\d+$/.test(index) ? `${name}[${index}]` : name);
  }
  if (parts.length > 0) return parts.join(".");
  if (typeof location["fieldName"] === "string") return location["fieldName"];
  return undefined;
}

/** Extract GoogleAdsFailure errors + request id + ErrorInfo from an error body. */
export function parseErrorBody(body: unknown): ParsedErrorBody {
  const parsed: ParsedErrorBody = { failures: [] };
  // googleAds:searchStream answers errors as a one-element JSON array (its response is a stream of
  // objects); the envelope itself is identical to the non-streaming one.
  const source = Array.isArray(body) ? (body.find((element) => isRecord(element) && isRecord(element["error"])) ?? body[0]) : body;
  const error = isRecord(source) ? (isRecord(source["error"]) ? source["error"] : source) : undefined;
  if (error === undefined) return parsed;
  if (typeof error["status"] === "string") parsed.status = error["status"];
  if (typeof error["message"] === "string") parsed.message = error["message"];
  const details = Array.isArray(error["details"]) ? (error["details"] as unknown[]) : [];
  for (const detail of details) {
    if (!isRecord(detail)) continue;
    const type = typeof detail["@type"] === "string" ? detail["@type"] : "";
    if (/GoogleAdsFailure$/.test(type)) {
      if (typeof detail["requestId"] === "string") parsed.requestId ??= detail["requestId"];
      const errors = Array.isArray(detail["errors"]) ? (detail["errors"] as unknown[]) : [];
      for (const err of errors) {
        if (!isRecord(err)) continue;
        const code = oneofValue(err["errorCode"]) ?? "unknown";
        const message = typeof err["message"] === "string" ? err["message"] : "";
        const field = locationOf(err["location"]);
        const trigger = triggerOf(err["trigger"]);
        parsed.failures.push({ code, message, ...(field !== undefined ? { field } : {}), ...(trigger !== undefined ? { trigger } : {}) });
      }
    } else if (/ErrorInfo$/.test(type)) {
      if (typeof detail["reason"] === "string") parsed.reason = detail["reason"];
      if (typeof detail["domain"] === "string") parsed.domain = detail["domain"];
    } else if (/RequestInfo$/.test(type) && typeof detail["requestId"] === "string") {
      parsed.requestId ??= detail["requestId"];
    }
  }
  if (parsed.failures.length === 0 && parsed.reason !== undefined) {
    parsed.failures.push({ code: parsed.reason, message: parsed.message ?? "" });
  }
  return parsed;
}

/** Partial failures come back inside an HTTP-200 Mutate*Response. */
export function partialFailures(body: Record<string, unknown>): GoogleAdsFailure[] {
  const error = body["partialFailureError"];
  if (!isRecord(error)) return [];
  return parseErrorBody({ error }).failures;
}

/** Extra hints keyed on the flattened error code or reason (case-insensitive: enum names arrive as written by Google). */
const ERROR_HINTS: Array<[RegExp, string]> = [
  [
    /cloud_project_not_approved_for_production|developer_token_not_approved|only_approved_for_test_accounts|test_account/i,
    "The Google Cloud project owning these credentials only has Test access: apply for Explorer or Basic access at https://console.cloud.google.com/google/ads-apis/overview (access levels are per Cloud project since developer tokens were sunset on 2026-09-09), or use a Google Ads test account",
  ],
  [/developer_token_(permission_denied|not_approved|prohibited|invalid)|action_not_permitted/i, "Check the API access level of the Google Cloud project owning these credentials (Explorer / Basic / Standard) at https://console.cloud.google.com/google/ads-apis/overview; developer tokens themselves are no longer used"],
  [/user_permission_denied|authorization_error\.user_not_associated|unauthorized_customer|customer_not_found|invalid_customer/i, "Add the credentials' identity (service account email or user) to the Google Ads account with the needed access level, or pass --login-customer-id <manager id> when accessing through a manager"],
  [/login_customer|requested_metrics_for_manager|customer_management/i, "Manager accounts need --login-customer-id set to the manager's own id; metrics are only available on client accounts"],
  [/query_error|request_error\.(unknown_field|required_field_missing|invalid_page_token|page_token_not_valid_in_query)|field_mask_error/i, "Check field names and syntax with `google-ads-axi fields <resource>` and the GAQL grammar (https://developers.google.com/google-ads/api/docs/query/grammar)"],
  [/date_range_error|invalid_date_range|date_error/i, "Use finite date ranges with dashes: segments.date BETWEEN '2026-01-01' AND '2026-01-31' or DURING LAST_7_DAYS"],
  [/rate_exceeded|resource_exhausted|quota_error/i, "You hit a rate limit: wait and retry with fewer or narrower calls (https://developers.google.com/google-ads/api/docs/best-practices/quotas)"],
  [/duplicate_|resource_already_exists/i, "An entity with these unique fields already exists; search for it first"],
  [/operation_not_allowed_for_removed_resource|resource_removed/i, "The target is removed; search for a current resource name"],
  [/concrete_type_required|requested_context_is_not_mutable/i, "Provide the concrete type / mutable fields the operation requires; see the REST reference for the resource"],
  [/policy_finding|policy_violation|ads_hots_/i, "The content was flagged by a Google Ads policy; see the policy detail in the message"],
];

function hintsFor(parsed: ParsedErrorBody): string[] {
  const codes = parsed.failures.map((f) => f.code);
  const hints = new Set<string>();
  for (const [pattern, hint] of ERROR_HINTS) {
    if (codes.some((code) => pattern.test(code)) || (parsed.reason !== undefined && pattern.test(parsed.reason))) hints.add(hint);
  }
  return [...hints];
}

function truncateMessage(message: string): string {
  const flat = message.replace(/\s+/g, " ").trim();
  return flat.length > 600 ? `${flat.slice(0, 600)}…` : flat;
}

export function axiCodeForStatus(status: number): string {
  switch (status) {
    case 400:
    case 422:
      return "VALIDATION_ERROR";
    case 401:
    case 403:
      return "AUTH_REQUIRED";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    case 504:
      return "TIMEOUT";
    default:
      return status >= 500 ? "API_ERROR" : "API_ERROR";
  }
}

export interface ErrorContext {
  commandPath: string;
  secrets: readonly string[];
}

/** Build the structured error for a non-2xx REST response. */
export function httpError(status: number, body: unknown, ctx: ErrorContext, requestId?: string): AxiError {
  const parsed = parseErrorBody(body);
  const requestIdFinal = requestId ?? parsed.requestId;
  const secrets = ctx.secrets;
  const first = parsed.failures[0];
  const summary = first !== undefined ? first.message || first.code : (parsed.message ?? `HTTP ${status}`);
  const help: string[] = [];
  const codes = [...new Set(parsed.failures.map((f) => f.code))].slice(0, 5);
  if (codes.length > 0) help.push(`error_code${codes.length > 1 ? "s" : ""}: ${codes.join(", ")}`);
  for (const failure of parsed.failures.slice(0, 5)) {
    const location = failure.field !== undefined ? ` at ${failure.field}` : "";
    const trigger = failure.trigger !== undefined ? ` (value: ${redact(failure.trigger, secrets).slice(0, 80)})` : "";
    if (failure.message && failure.message !== summary) help.push(`${redact(failure.message, secrets)}${location}${trigger}`);
    else if (location.length > 0 || trigger.length > 0) help.push(`${failure.code}${location}${trigger}`);
  }
  help.push(...hintsFor(parsed));
  if (parsed.reason !== undefined && parsed.reason !== first?.code) help.push(`reason: ${parsed.reason}${parsed.domain ? ` (${parsed.domain})` : ""}`);
  if (requestIdFinal !== undefined) help.push(`Google request id: ${requestIdFinal}`);
  help.push(`Check the request against \`${ctx.commandPath} --help\``);

  const message = redact(truncateMessage(summary), secrets);
  switch (axiCodeForStatus(status)) {
    case "VALIDATION_ERROR":
      return new AxiError(`Google Ads rejected the request: ${message}`, "VALIDATION_ERROR", [...new Set(help)]);
    case "AUTH_REQUIRED": {
      // Authorization failures are usually account access, not bad credentials: say what Google said first.
      const authHelp: string[] = [];
      if (codes.length > 0) authHelp.push(`error_code${codes.length > 1 ? "s" : ""}: ${codes.join(", ")}`);
      authHelp.push(...hintsFor(parsed));
      authHelp.push("Check GOOGLE_APPLICATION_CREDENTIALS / GOOGLE_ADS_ACCESS_TOKEN and GOOGLE_ADS_DEVELOPER_TOKEN");
      if (requestIdFinal !== undefined) authHelp.push(`Google request id: ${requestIdFinal}`);
      return new AxiError(`Google Ads rejected authentication/authorization: ${message}`, "AUTH_REQUIRED", dedupe(authHelp));
    }
    case "NOT_FOUND":
      return new AxiError(`Google Ads resource not found: ${message}`, "NOT_FOUND", dedupe([...help, "Verify the id with `google-ads-axi search` or `google-ads-axi customers list`"]));
    case "CONFLICT":
      return new AxiError(`Google Ads conflict: ${message}`, "CONFLICT", dedupe(help));
    case "RATE_LIMITED":
      return new AxiError("Google Ads rate limit hit", "RATE_LIMITED", [
        "Wait for the quota window, then retry with fewer or narrower calls",
        "https://developers.google.com/google-ads/api/docs/best-practices/quotas",
        ...(requestIdFinal !== undefined ? [`Google request id: ${requestIdFinal}`] : []),
      ]);
    case "TIMEOUT":
      return new AxiError(`Google Ads request timed out: ${message}`, "TIMEOUT", ["Retry, or raise GOOGLE_ADS_TIMEOUT_MS", ...(requestIdFinal ? [`Google request id: ${requestIdFinal}`] : [])]);
    default:
      return new AxiError(`Google Ads API error (HTTP ${status}): ${message}`, "API_ERROR", dedupe(help));
  }
}

function dedupe(items: string[]): string[] {
  return [...new Set(items.filter((item) => item.length > 0))];
}

const CREDENTIAL_FAILURE =
  /could not load the default credentials|no_adc_found|unable to read the credential|credential file|key file|private key|DECODER routines|invalid_grant|unauthorized_client|invalid_client|no credentials|credentials? (?:not|were|could|are invalid|provided)|ENOENT: no such file/i;

export function isCredentialFailure(message: string): boolean {
  return CREDENTIAL_FAILURE.test(message);
}

/** Map any thrown value (fetch errors, auth errors, AxiErrors) to an AxiError. */
export function toAxiError(error: unknown, ctx: ErrorContext): AxiError {
  if (error instanceof AxiError) return error;
  const message = redact(truncateMessage(error instanceof Error ? error.message : String(error)), ctx.secrets);
  if (isCredentialFailure(error instanceof Error ? error.message : "")) {
    return new AxiError(`Google Ads authentication failed: ${message}`, "AUTH_REQUIRED", [
      "Check GOOGLE_APPLICATION_CREDENTIALS points to a valid service account key JSON (or Application Default Credentials)",
      "Or export GOOGLE_ADS_ACCESS_TOKEN with a pre-minted OAuth token",
      "Enable the Google Ads API in the key's Google Cloud project and add the service account's email as a user on the Google Ads account",
      "https://developers.google.com/google-ads/api/docs/oauth/service-accounts",
    ]);
  }
  const raw = error instanceof Error ? error.message : String(error);
  if (/timed out|timeout|aborted|AbortError|TIMEOUT/i.test(raw) || (error instanceof Error && error.name === "TimeoutError")) {
    return new AxiError(`Google Ads request timed out: ${message}`, "TIMEOUT", ["Retry, or raise GOOGLE_ADS_TIMEOUT_MS"]);
  }
  if (/econnrefused|enotfound|eai_again|econnreset|socket hang up|fetch failed|network|UND_ERR/i.test(raw)) {
    return new AxiError(`Network error reaching Google Ads: ${message}`, "NETWORK_ERROR", ["Check your connection and GOOGLE_ADS_API_URL"]);
  }
  return new AxiError(`Google Ads request failed: ${message}`, "API_ERROR", [`Run \`${ctx.commandPath} --help\` to check the request shape`]);
}
