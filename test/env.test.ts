import { describe, expect, it } from "vitest";
import { AxiError } from "axi-sdk-js";
import { authMethodOf, redact, resolveConfig, validateApiUrl } from "../src/lib/env.js";
import { requireAuth, requireWrite } from "../src/lib/auth.js";
import { toAxiError, parseErrorBody, partialFailures, httpError } from "../src/api/errors.js";
import { unauthenticatedContext, TEST_CONFIG } from "./helpers.js";

const base = { GOOGLE_APPLICATION_CREDENTIALS: undefined, GOOGLE_ADS_ACCESS_TOKEN: undefined, GOOGLE_ADS_DEVELOPER_TOKEN: undefined };

describe("lib/env", () => {
  it("resolves defaults with nothing set", () => {
    const config = resolveConfig(base);
    expect(config).toMatchObject({ apiUrl: "https://googleads.googleapis.com", apiVersion: "v26", readOnly: false, timeoutMs: 60_000, secrets: [] });
    expect(authMethodOf(config)).toBe("none");
  });

  it("validates the API URL (HTTPS only, no creds/query/fragment)", () => {
    expect(validateApiUrl("https://example.com/")).toBe("https://example.com");
    for (const bad of ["http://example.com", "https://u:p@example.com", "https://example.com/?x=1", "https://example.com/#f", "not a url"]) {
      expect(() => validateApiUrl(bad), bad).toThrow(AxiError);
    }
  });

  it("rejects placeholder or whitespace developer tokens and keeps them as secrets", () => {
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_DEVELOPER_TOKEN: "INSERT_DEVELOPER_TOKEN" })).toThrow(/placeholder/);
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_DEVELOPER_TOKEN: "a b c" })).toThrow(AxiError);
    const config = resolveConfig({ ...base, GOOGLE_ADS_DEVELOPER_TOKEN: "tok_abc123", GOOGLE_ADS_ACCESS_TOKEN: "ya29.abc" });
    expect(authMethodOf(config)).toBe("access-token");
    expect(config.secrets).toEqual(["tok_abc123", "ya29.abc"]);
    expect(redact("Bearer ya29.abc with tok_abc123", config.secrets)).toBe("Bearer ya29.*** with ***");
  });

  it("refuses both an access token and a credentials path", () => {
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_ACCESS_TOKEN: "x", GOOGLE_APPLICATION_CREDENTIALS: "/x.json" })).toThrow(/not both/);
  });

  it("cleans customer and login ids, validates timeouts, and parses read-only", () => {
    const config = resolveConfig({ ...base, GOOGLE_ADS_CUSTOMER_ID: "123-456-7890", GOOGLE_ADS_LOGIN_CUSTOMER_ID: "9876543210", GOOGLE_ADS_READ_ONLY: "yes", GOOGLE_ADS_TIMEOUT_MS: "5000" });
    expect(config.customerId).toBe("1234567890");
    expect(config.loginCustomerId).toBe("9876543210");
    expect(config.readOnly).toBe(true);
    expect(config.timeoutMs).toBe(5000);
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_CUSTOMER_ID: "abc" })).toThrow(AxiError);
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_TIMEOUT_MS: "10" })).toThrow(/between/);
    expect(() => resolveConfig({ ...base, GOOGLE_ADS_TIMEOUT_MS: "abc" })).toThrow(/integer/);
  });

  it("redacts credential-shaped text regardless of loaded secrets", () => {
    expect(redact("key -----BEGIN PRIVATE KEY----- XX -----END PRIVATE KEY----- ya29.sy9.x eyJhbGciOi.eyJzdWIi.eyJzaWci AIzaSyA1234567890abcdefghijklmnopqrstuv Bearer abcdefghijklmnopqrstuvwxyz1234")).toBe(
      "key *** ya29.*** *** *** Bearer ***",
    );
  });
});

describe("lib/auth", () => {
  it("demands credentials before any network call; a developer token is optional (sunset 2026-09-09)", () => {
    const ctx = unauthenticatedContext();
    expect(() => requireAuth(ctx, "google-ads-axi search")).toThrow(/needs Google credentials/);
    const withCreds = { config: { ...TEST_CONFIG, developerToken: undefined } };
    expect(() => requireAuth({ config: withCreds.config }, "google-ads-axi search")).not.toThrow();
    expect(() => requireAuth({ config: { ...TEST_CONFIG, credentialsPath: undefined, credentialType: undefined, accessToken: "t" } }, "x")).not.toThrow();
    expect(() => requireWrite({ config: { ...TEST_CONFIG, readOnly: true } }, "c", "create x")).toThrow(/GOOGLE_ADS_READ_ONLY/);
    expect(() => requireWrite({ config: TEST_CONFIG }, "c", "create x")).not.toThrow();
  });
});

describe("api/errors", () => {
  const envelope = {
    error: {
      code: 400,
      message: "Request contains an invalid argument.",
      status: "INVALID_ARGUMENT",
      details: [
        {
          "@type": "type.googleapis.com/google.ads.googleads.v26.errors.GoogleAdsFailure",
          requestId: "req-1",
          errors: [
            { errorCode: { requestError: "UNKNOWN_FIELD" }, message: "The field 'operations[0].create.foo' is unknown.", location: { fieldPathElements: [{ fieldName: "operations", index: 0 }, { fieldName: "create" }] }, trigger: { stringValue: "foo" } },
            { errorCode: { queryError: "UNRECOGNIZED_FIELD" }, message: "Field 'campaign.clicks' not found." },
          ],
        },
        { "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "DEVELOPER_TOKEN_PERMISSION_DENIED", domain: "googleapis.com" },
      ],
    },
  };

  it("parses GoogleAdsFailure details", () => {
    const parsed = parseErrorBody(envelope);
    expect(parsed.requestId).toBe("req-1");
    expect(parsed.reason).toBe("DEVELOPER_TOKEN_PERMISSION_DENIED");
    expect(parsed.failures).toEqual([
      { code: "request_error.UNKNOWN_FIELD", message: "The field 'operations[0].create.foo' is unknown.", field: "operations[0].create", trigger: "foo" },
      { code: "query_error.UNRECOGNIZED_FIELD", message: "Field 'campaign.clicks' not found." },
    ]);
    expect(parseErrorBody("not json").failures).toEqual([]);
    expect(parseErrorBody({ error: { code: 500, message: "boom", status: "INTERNAL" } }).message).toBe("boom");
  });

  it("maps HTTP statuses to AXI codes with hints and the request id", () => {
    const ctx = { commandPath: "google-ads-axi campaigns mutate", secrets: ["secret-token"] };
    const validation = httpError(400, envelope, ctx);
    expect(validation.code).toBe("VALIDATION_ERROR");
    expect(validation.message).toContain("Google Ads rejected the request: The field 'operations[0].create.foo' is unknown.");
    expect(validation.suggestions.join("\n")).toContain("error_codes: request_error.UNKNOWN_FIELD, query_error.UNRECOGNIZED_FIELD");
    expect(validation.suggestions.join("\n")).toContain("at operations[0].create");
    expect(validation.suggestions.join("\n")).toContain("`google-ads-axi fields <resource>`");
    expect(validation.suggestions.join("\n")).toContain("Google request id: req-1");
    expect(httpError(403, envelope, ctx).code).toBe("AUTH_REQUIRED");
    expect(httpError(403, envelope, ctx).suggestions.join("\n")).toContain("Google Cloud project");
    expect(httpError(403, envelope, ctx).suggestions.join("\n")).toContain("error_codes:");
    expect(httpError(404, { error: { message: "x" } }, ctx).code).toBe("NOT_FOUND");
    expect(httpError(409, {}, ctx).code).toBe("CONFLICT");
    expect(httpError(429, {}, ctx).code).toBe("RATE_LIMITED");
    expect(httpError(504, {}, ctx).code).toBe("TIMEOUT");
    expect(httpError(503, {}, ctx).code).toBe("API_ERROR");
    expect(httpError(401, {}, ctx).code).toBe("AUTH_REQUIRED");
  });

  it("adds hints for access, manager, date, and rate-limit errors", () => {
    const ctx = { commandPath: "c", secrets: [] };
    const body = (code: Record<string, string>) => ({ error: { code: 403, status: "PERMISSION_DENIED", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: code, message: "m" }] }] } });
    expect(httpError(403, body({ authorizationError: "USER_PERMISSION_DENIED" }), ctx).suggestions.join("\n")).toContain("Add the credentials' identity");
    expect(httpError(400, { error: { code: 400, status: "INVALID_ARGUMENT", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { requestError: "REQUESTED_METRICS_FOR_MANAGER" }, message: "m" }] }] } }, ctx).suggestions.join("\n")).toContain("login-customer-id");
    const dateBody = { error: { code: 400, status: "INVALID_ARGUMENT", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { dateRangeError: "INVALID_DATE_RANGE" }, message: "m" }] }] } };
    expect(httpError(400, dateBody, ctx).suggestions.join("\n")).toContain("dashes");
    const rateBody = { error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { quotaError: "RATE_EXCEEDED" }, message: "m" }] }] } };
    expect(httpError(429, rateBody, ctx).code).toBe("RATE_LIMITED");
  });

  it("redacts secrets and truncates long messages", () => {
    const err = httpError(400, { error: { message: "token secret-token " + "x".repeat(1000) } }, { commandPath: "c", secrets: ["secret-token"] });
    expect(err.message).not.toContain("secret-token");
    expect(err.message.length).toBeLessThan(700);
  });

  it("extracts partial failures from HTTP-200 mutate responses", () => {
    const failures = partialFailures({ results: [{ resourceName: "customers/1/campaigns/2" }], partialFailureError: { code: 400, message: "partial", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { campaignError: "DUPLICATE_CAMPAIGN_NAME" }, message: "dup", location: { fieldPathElements: [{ fieldName: "operations", index: 1 }] } }] }] } });
    expect(failures).toEqual([{ code: "campaign_error.DUPLICATE_CAMPAIGN_NAME", message: "dup", field: "operations[1]" }]);
    expect(partialFailures({ results: [] })).toEqual([]);
  });

  it("maps thrown errors: credentials, timeouts, network, passthrough", () => {
    const ctx = { commandPath: "c", secrets: [] };
    expect(toAxiError(new Error("Could not load the default credentials"), ctx).code).toBe("AUTH_REQUIRED");
    expect(toAxiError(Object.assign(new Error("timeout"), { name: "TimeoutError" }), ctx).code).toBe("TIMEOUT");
    expect(toAxiError(new Error("fetch failed: ECONNRESET"), ctx).code).toBe("NETWORK_ERROR");
    expect(toAxiError(new Error("weird"), ctx).code).toBe("API_ERROR");
    const axi = new AxiError("x", "NOT_FOUND");
    expect(toAxiError(axi, ctx)).toBe(axi);
  });
});
