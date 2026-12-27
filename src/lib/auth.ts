import { AxiError } from "axi-sdk-js";
import { DOCS_DEV_TOKEN, DOCS_SA, authMethodOf, type GoogleAdsConfig } from "./env.js";

export interface AuthAware {
  config: GoogleAdsConfig;
}

/**
 * Fail fast with actionable guidance when credentials or the developer token
 * are missing. Runs before google-auth-library loads or any network call.
 */
export function requireAuth(ctx: AuthAware, commandPath: string): void {
  const method = authMethodOf(ctx.config);
  if (method === "none") {
    throw new AxiError(`${commandPath} needs Google credentials`, "AUTH_REQUIRED", [
      "Export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json and add the service account's email as a user on the Google Ads account:",
      DOCS_SA,
      "Or export GOOGLE_ADS_ACCESS_TOKEN with a pre-minted OAuth token (any Application Default Credentials type works too)",
    ]);
  }
  if (ctx.config.developerToken === undefined) {
    throw new AxiError(`${commandPath} needs a Google Ads API developer token`, "AUTH_REQUIRED", [
      "Export GOOGLE_ADS_DEVELOPER_TOKEN with the token from the Google Ads UI (Tools > API Center)",
      DOCS_DEV_TOKEN,
    ]);
  }
}

/**
 * Refuse writes under GOOGLE_ADS_READ_ONLY before any network call. The API
 * has a single scope, so this local refusal is the read-only guarantee.
 */
export function requireWrite(ctx: AuthAware, commandPath: string, action: string): void {
  if (ctx.config.readOnly) {
    throw new AxiError(`${commandPath} refused: GOOGLE_ADS_READ_ONLY is set`, "VALIDATION_ERROR", [
      `Would ${action}`,
      "Unset GOOGLE_ADS_READ_ONLY to allow writes",
    ]);
  }
}
