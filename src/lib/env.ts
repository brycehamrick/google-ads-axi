import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, resolve } from "node:path";
import { AxiError } from "axi-sdk-js";
import { cleanCustomerId } from "./ids.js";

/**
 * Environment-driven configuration. Everything resolves here once per process
 * and is validated before any command touches credentials or the network.
 */

export const DEFAULT_API_URL = "https://googleads.googleapis.com";
/** Google Ads publishes a single OAuth scope; read-only deployments are enforced locally. */
export const SCOPE = "https://www.googleapis.com/auth/adwords";
export const DEFAULT_TIMEOUT_MS = 60_000;
export const DOCS_AUTH = "https://developers.google.com/google-ads/api/docs/oauth/overview";
export const DOCS_DEV_TOKEN = "https://developers.google.com/google-ads/api/docs/get-started/dev-token";
/** API access levels (Test / Explorer / Basic / Standard) are granted per Google Cloud project since the 2026-09-09 token sunset. */
export const DOCS_ACCESS_LEVELS = "https://developers.google.com/google-ads/api/docs/api-policy/access-levels";
export const CONSOLE_ADS_API = "https://console.cloud.google.com/google/ads-apis/overview";
export const DOCS_SA = "https://developers.google.com/google-ads/api/docs/oauth/service-accounts";

export type AuthMethod = "access-token" | "service-account" | "adc" | "none";

export interface GoogleAdsConfig {
  /** HTTPS API base URL (no trailing slash). */
  apiUrl: string;
  /** API version path segment used by the generic engine, e.g. v26. */
  apiVersion: string;
  /** Legacy developer token from GOOGLE_ADS_DEVELOPER_TOKEN. Optional since the 2026-09-09 sunset: sent when set, ignored by the API. */
  developerToken?: string;
  /** Pre-minted OAuth access token from GOOGLE_ADS_ACCESS_TOKEN (no ADC involved). */
  accessToken?: string;
  /** Expanded path from GOOGLE_APPLICATION_CREDENTIALS, when set. */
  credentialsPath?: string;
  /** `type` field of the credentials file (service_account, authorized_user, external_account, ...). */
  credentialType?: string;
  /** Default customer id from GOOGLE_ADS_CUSTOMER_ID (digits). */
  customerId?: string;
  /** Default login-customer-id from GOOGLE_ADS_LOGIN_CUSTOMER_ID (digits). */
  loginCustomerId?: string;
  /** GOOGLE_ADS_READ_ONLY: every write refused locally. */
  readOnly: boolean;
  /** Per-call timeout in milliseconds. */
  timeoutMs: number;
  /** Values that must never reach stdout: key material, tokens, project ids. */
  secrets: string[];
}

export function expandHome(path: string, home: string = homedir()): string {
  if (path === "~") return home;
  if (path.startsWith("~/")) return resolve(home, path.slice(2));
  return path;
}

/** Validate the API base URL. HTTPS only, no embedded credentials, query, or fragment. */
export function validateApiUrl(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new AxiError(`GOOGLE_ADS_API_URL is not a valid URL: ${raw}`, "VALIDATION_ERROR", [
      `Set GOOGLE_ADS_API_URL=${DEFAULT_API_URL} (default) or another https:// URL`,
    ]);
  }
  if (parsed.protocol !== "https:") {
    throw new AxiError(`GOOGLE_ADS_API_URL must use HTTPS, got protocol ${parsed.protocol}`, "VALIDATION_ERROR", [
      `The Google Ads API base is ${DEFAULT_API_URL}`,
    ]);
  }
  if (parsed.username || parsed.password) {
    throw new AxiError("GOOGLE_ADS_API_URL must not contain embedded credentials", "VALIDATION_ERROR", [
      "Pass credentials via GOOGLE_APPLICATION_CREDENTIALS instead",
    ]);
  }
  if (parsed.search || parsed.hash) {
    throw new AxiError("GOOGLE_ADS_API_URL must not contain query parameters or fragments", "VALIDATION_ERROR");
  }
  return parsed.toString().replace(/\/$/, "");
}

/** Fields of a credentials file that identify the project or grant access. */
const SECRET_FIELDS = ["private_key", "private_key_id", "client_id", "client_secret", "refresh_token", "token", "project_id", "client_email", "audience", "credential_source"] as const;

export interface LoadedCredentials {
  path: string;
  type?: string;
  secrets: string[];
}

/**
 * Read GOOGLE_APPLICATION_CREDENTIALS eagerly so a missing or malformed key
 * fails fast with actionable guidance - before google-auth-library loads or
 * any network call is attempted.
 */
export function loadCredentials(rawPath: string): LoadedCredentials {
  const path = expandHome(rawPath.trim());
  if (path.length === 0) {
    throw new AxiError("GOOGLE_APPLICATION_CREDENTIALS is set but empty", "VALIDATION_ERROR", [
      "Export the path to a service account key JSON file",
      DOCS_SA,
    ]);
  }
  if (!isAbsolute(path)) {
    throw new AxiError(`GOOGLE_APPLICATION_CREDENTIALS must be an absolute path, got: ${rawPath}`, "VALIDATION_ERROR", [
      "Use an absolute path such as ~/.config/gcp/google-ads-sa.json",
    ]);
  }
  if (!existsSync(path)) {
    throw new AxiError(`GOOGLE_APPLICATION_CREDENTIALS file not found: ${path}`, "VALIDATION_ERROR", [
      "Check the path, or create a service account key:",
      DOCS_SA,
    ]);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new AxiError(`GOOGLE_APPLICATION_CREDENTIALS is not valid JSON (${path}): ${message}`, "VALIDATION_ERROR", [
      "Re-download the key file from the Google Cloud console",
    ]);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new AxiError("GOOGLE_APPLICATION_CREDENTIALS must contain a JSON object", "VALIDATION_ERROR");
  }
  const record = parsed as Record<string, unknown>;
  const type = typeof record["type"] === "string" ? record["type"] : undefined;
  if (type === "service_account" && (typeof record["client_email"] !== "string" || typeof record["private_key"] !== "string")) {
    throw new AxiError("Service account key file is missing client_email or private_key", "VALIDATION_ERROR", [
      "Re-download the JSON key from the Google Cloud console",
    ]);
  }
  if (type === undefined) {
    throw new AxiError("Credentials file has no `type` field; it is not a Google credentials JSON", "VALIDATION_ERROR", [
      "Use a service account key, an Application Default Credentials file (`gcloud auth application-default login`), or a workload identity file",
    ]);
  }
  const secrets: string[] = [];
  const collect = (value: unknown, key: string): void => {
    if (typeof value === "string" && value.length >= 6 && key !== "type") secrets.push(value);
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      for (const [k, inner] of Object.entries(value as Record<string, unknown>)) collect(inner, k);
    }
  };
  for (const field of SECRET_FIELDS) collect(record[field], field);
  return { path, type, secrets };
}

/** Redact anything that looks like a Google credential from error text. */
export function redact(text: string, secrets: readonly string[] = []): string {
  let out = text;
  out = out.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "***");
  out = out.replace(/\bya29\.[A-Za-z0-9._-]+/g, "ya29.***");
  out = out.replace(/\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\b/g, "***");
  out = out.replace(/\bAIza[0-9A-Za-z_-]{35}\b/g, "***");
  out = out.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/g, "Bearer ***");
  for (const secret of secrets) {
    if (secret.length >= 6) out = out.split(secret).join("***");
  }
  return out;
}

function parseBoolean(raw: string | undefined): boolean {
  if (raw === undefined) return false;
  const value = raw.trim().toLowerCase();
  if (value === "" || value === "0" || value === "false" || value === "no" || value === "off") return false;
  return true;
}

function digits(raw: string | undefined, name: string): string | undefined {
  const value = raw?.trim();
  if (value === undefined || value.length === 0) return undefined;
  const cleaned = cleanCustomerId(value);
  if (cleaned.length === 0) {
    throw new AxiError(`${name} must be a customer id (digits, hyphens allowed), got: ${value}`, "VALIDATION_ERROR");
  }
  return cleaned;
}

export function authMethodOf(config: Pick<GoogleAdsConfig, "accessToken" | "credentialsPath" | "credentialType">): AuthMethod {
  if (config.accessToken !== undefined) return "access-token";
  if (config.credentialsPath !== undefined) return config.credentialType === "service_account" ? "service-account" : "adc";
  return "none";
}

export function resolveConfig(env: NodeJS.ProcessEnv = process.env, apiVersion = "v26"): GoogleAdsConfig {
  const apiUrl = validateApiUrl(env["GOOGLE_ADS_API_URL"]?.trim() || DEFAULT_API_URL);

  const rawTimeout = env["GOOGLE_ADS_TIMEOUT_MS"]?.trim();
  let timeoutMs = DEFAULT_TIMEOUT_MS;
  if (rawTimeout !== undefined && rawTimeout.length > 0) {
    if (!/^\d+$/.test(rawTimeout)) {
      throw new AxiError(`GOOGLE_ADS_TIMEOUT_MS must be an integer, got: ${rawTimeout}`, "VALIDATION_ERROR");
    }
    timeoutMs = Number(rawTimeout);
    if (timeoutMs < 1_000 || timeoutMs > 600_000) {
      throw new AxiError("GOOGLE_ADS_TIMEOUT_MS must be between 1000 and 600000", "VALIDATION_ERROR");
    }
  }

  const config: GoogleAdsConfig = {
    apiUrl,
    apiVersion,
    readOnly: parseBoolean(env["GOOGLE_ADS_READ_ONLY"]),
    timeoutMs,
    secrets: [],
    customerId: digits(env["GOOGLE_ADS_CUSTOMER_ID"], "GOOGLE_ADS_CUSTOMER_ID"),
    loginCustomerId: digits(env["GOOGLE_ADS_LOGIN_CUSTOMER_ID"], "GOOGLE_ADS_LOGIN_CUSTOMER_ID"),
  };

  const developerToken = env["GOOGLE_ADS_DEVELOPER_TOKEN"]?.trim();
  if (developerToken !== undefined && developerToken.length > 0) {
    if (/^INSERT_DEVELOPER_TOKEN$/i.test(developerToken) || /\s/.test(developerToken)) {
      throw new AxiError("GOOGLE_ADS_DEVELOPER_TOKEN looks like a placeholder or contains whitespace", "VALIDATION_ERROR", [
        "Developer tokens were sunset on 2026-09-09 and are ignored by the API; the variable is optional (remove it, or keep the legacy value)",
        `API access is granted per Google Cloud project: ${CONSOLE_ADS_API}`,
      ]);
    }
    config.developerToken = developerToken;
    config.secrets.push(developerToken);
  }

  const rawToken = env["GOOGLE_ADS_ACCESS_TOKEN"]?.trim();
  const rawPath = env["GOOGLE_APPLICATION_CREDENTIALS"]?.trim();
  if (rawToken !== undefined && rawToken.length > 0) {
    if (rawPath !== undefined && rawPath.length > 0) {
      throw new AxiError("Set either GOOGLE_ADS_ACCESS_TOKEN or GOOGLE_APPLICATION_CREDENTIALS, not both", "VALIDATION_ERROR");
    }
    config.accessToken = rawToken;
    config.secrets.push(rawToken);
    return config;
  }
  if (rawPath !== undefined && rawPath.length > 0) {
    const loaded = loadCredentials(rawPath);
    config.credentialsPath = loaded.path;
    config.credentialType = loaded.type;
    config.secrets.push(...loaded.secrets);
  }
  return config;
}
