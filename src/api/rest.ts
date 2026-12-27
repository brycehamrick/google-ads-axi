import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { AxiError } from "axi-sdk-js";
import { SCOPE, type GoogleAdsConfig } from "../lib/env.js";
import { VERSION } from "../version.js";
import type { HttpVerb } from "./catalog.js";
import type { CallOptions, GoogleAdsClient, RawResponse, UploadFile } from "./client.js";
import { asRecord } from "./client.js";
import { httpError, toAxiError } from "./errors.js";

/**
 * REST transport for the Google Ads API - the only module that touches
 * `fetch` or google-auth-library.
 *
 * - Every call carries `Authorization` (service account / ADC via
 *   google-auth-library, or a pre-minted GOOGLE_ADS_ACCESS_TOKEN),
 *   the legacy `developer-token` only when configured (ignored by the API since
 *   the 2026-09-09 sunset), and `login-customer-id` when configured.
 * - `stream` decodes the JSON-array (or concatenated-object) batches that
 *   `googleAds:searchStream` returns and yields them one by one, so callers
 *   can stop early without downloading the whole report.
 * - `upload` runs the resumable media protocol (session POST, then PUT of the
 *   bytes) used by `youTubeVideoUploads:create`.
 * - Bounded retries: one after backoff on 429/500/503 (capping Retry-After).
 * - google-auth-library is imported lazily so `--version`, `--help`, and the
 *   unauthenticated home view never pay its load time.
 */

export interface AuthLike {
  getRequestHeaders(url?: string): Promise<Headers | Record<string, string>>;
}

export interface RestDeps {
  /** Injected auth (tests pass a fake). */
  auth?: AuthLike;
  fetchImpl?: typeof fetch;
  /** Overrides config.apiUrl (tests point at a local http server). */
  apiUrl?: string;
  apiVersion?: string;
  /** Extra hosts allowed for resumable upload session URLs (tests). */
  allowUploadHosts?: string[];
  userAgent?: string;
  sleep?: (ms: number) => Promise<void>;
}

const MAX_RETRIES = 1;
const DEFAULT_RETRY_MS = 1_500;
const MAX_RETRY_MS = 10_000;

function parseJson(text: string): unknown {
  if (text.length === 0) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function lowerHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

function isRetryable(status: number): boolean {
  return status === 429 || status === 500 || status === 503;
}

function retryDelayMs(response: Response): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter !== null) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.min(Math.max(seconds * 1000, 500), MAX_RETRY_MS);
  }
  return DEFAULT_RETRY_MS;
}

/**
 * Incremental parser for the two framings Google's REST gateway uses for
 * `googleAds:searchStream`: one JSON array of batch objects (the live format,
 * pretty-printed and streamed, errors included: `[{"error":{...}}]`), or
 * consecutive top-level objects with or without newline separators. The first
 * structural byte decides; both yield each batch object as soon as it closes.
 */
export class JsonStreamParser {
  private buffer = "";
  private pos = 0;
  private depth = 0;
  /** Depth at which a complete batch sits: 0 for concatenated objects, 1 inside the array framing. */
  private base = 0;
  private framed = false;
  private inString = false;
  private escaped = false;
  private start = -1;

  /** Appends decoded text and returns every complete batch object it closes. */
  push(text: string): Array<Record<string, unknown>> {
    this.buffer += text;
    return this.scan();
  }

  end(): Array<Record<string, unknown>> {
    const rest = this.buffer.slice(this.start >= 0 ? this.start : this.pos).trim();
    if (rest.length === 0 || rest === "]") return [];
    const parsed = parseJson(rest);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? [parsed as Record<string, unknown>] : [];
  }

  private scan(): Array<Record<string, unknown>> {
    const out: Array<Record<string, unknown>> = [];
    for (; this.pos < this.buffer.length; this.pos++) {
      const ch = this.buffer[this.pos];
      if (this.inString) {
        if (this.escaped) this.escaped = false;
        else if (ch === "\\") this.escaped = true;
        else if (ch === '"') this.inString = false;
        continue;
      }
      if (!this.framed) {
        // Leading whitespace is skipped; `[` opens the array framing, `{` the concatenated one.
        if (ch === "[") {
          this.framed = true;
          this.base = 1;
          this.depth = 1;
          continue;
        }
        if (ch !== "{") continue;
        this.framed = true;
      }
      if (ch === '"') {
        this.inString = true;
      } else if (ch === "{" || ch === "[") {
        if (this.depth === this.base) this.start = this.pos;
        this.depth++;
      } else if (ch === "}" || ch === "]") {
        this.depth--;
        if (this.depth === this.base && this.start >= 0) {
          const parsed = parseJson(this.buffer.slice(this.start, this.pos + 1));
          if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) out.push(parsed as Record<string, unknown>);
          this.start = -1;
        }
        if (this.depth < 0) this.depth = 0;
      }
    }
    // Keep only the unconsumed tail (a batch still in progress) so long streams stay bounded.
    // Everything before `pos` was already scanned, so after trimming `pos` sits at the end.
    const keepFrom = this.start >= 0 ? this.start : this.pos;
    if (keepFrom > 0) {
      this.buffer = this.buffer.slice(keepFrom);
      if (this.start >= 0) this.start = 0;
    }
    this.pos = this.buffer.length;
    return out;
  }
}

function staticAuth(token: string): AuthLike {
  return {
    async getRequestHeaders() {
      return { Authorization: `Bearer ${token}` };
    },
  };
}

export class RestGoogleAdsClient implements GoogleAdsClient {
  private readonly secrets: readonly string[];
  private readonly baseUrl: string;
  private readonly apiVersion: string;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly userAgent: string;
  private authPromise: Promise<AuthLike> | undefined;
  private authRef: AuthLike | undefined;

  constructor(
    private readonly config: GoogleAdsConfig,
    private readonly deps: RestDeps = {},
  ) {
    this.secrets = config.secrets;
    this.baseUrl = (deps.apiUrl ?? config.apiUrl).replace(/\/$/, "");
    this.apiVersion = deps.apiVersion ?? config.apiVersion;
    this.fetchImpl = deps.fetchImpl ?? fetch;
    this.sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.userAgent = deps.userAgent ?? `google-ads-axi/${VERSION} (node)`;
    if (deps.auth !== undefined) {
      this.authRef = deps.auth;
    } else if (config.accessToken !== undefined) {
      this.authRef = staticAuth(config.accessToken);
    }
  }

  static create(config: GoogleAdsConfig, deps: RestDeps = {}): RestGoogleAdsClient {
    return new RestGoogleAdsClient(config, deps);
  }

  private auth(): Promise<AuthLike> {
    if (this.authRef !== undefined) return Promise.resolve(this.authRef);
    this.authPromise ??= (async () => {
      const { GoogleAuth } = await import("google-auth-library");
      const auth = new GoogleAuth({ scopes: [SCOPE] });
      const client = await auth.getClient();
      const like: AuthLike = {
        getRequestHeaders: (url?: string) => client.getRequestHeaders(url) as Promise<Headers | Record<string, string>>,
      };
      this.authRef = like;
      return like;
    })().catch((error: unknown) => {
      this.authPromise = undefined;
      throw error;
    });
    return this.authPromise;
  }

  private errorContext(commandPath?: string): { commandPath: string; secrets: readonly string[] } {
    return { commandPath: commandPath ?? "google-ads-axi", secrets: this.secrets };
  }

  absoluteUrl(path: string): string {
    const clean = path.replace(/^\/+/, "");
    if (/^https?:\/\//.test(clean)) return clean;
    // Media upload paths from the discovery document already carry the version (`resumable/upload/v26/...`).
    if (/^(resumable\/)?upload\//.test(clean)) return `${this.baseUrl}/${clean}`;
    if (clean.startsWith(`${this.apiVersion}/`)) return `${this.baseUrl}/${clean}`;
    return `${this.baseUrl}/${this.apiVersion}/${clean}`;
  }

  private async headers(opts: CallOptions, url?: string): Promise<Headers> {
    const headers = new Headers({
      "content-type": "application/json",
      accept: "application/json",
      "user-agent": this.userAgent,
    });
    if (this.config.developerToken !== undefined) headers.set("developer-token", this.config.developerToken);
    const login = opts.loginCustomerId ?? this.config.loginCustomerId;
    if (login !== undefined && login.length > 0) headers.set("login-customer-id", login);
    if (opts.linkedCustomerId !== undefined && opts.linkedCustomerId.length > 0) headers.set("linked-customer-id", opts.linkedCustomerId);
    const ctx = this.errorContext(opts.commandPath);
    try {
      const auth = await this.auth();
      const authHeaders = new Headers(await auth.getRequestHeaders(url));
      authHeaders.forEach((value, key) => headers.set(key, value));
    } catch (error) {
      throw toAxiError(error, ctx);
    }
    return headers;
  }

  private timeout(opts: CallOptions): AbortSignal {
    return AbortSignal.timeout(opts.timeoutMs ?? this.config.timeoutMs);
  }

  async request(method: HttpVerb, path: string, body?: unknown, opts: CallOptions = {}): Promise<RawResponse> {
    const ctx = this.errorContext(opts.commandPath);
    const url = this.absoluteUrl(path);
    for (let attempt = 0; ; attempt++) {
      let response: Response;
      try {
        const headers = await this.headers(opts, url);
        response = await this.fetchImpl(url, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: this.timeout(opts),
        });
      } catch (error) {
        throw toAxiError(error, ctx);
      }
      const text = await response.text();
      const parsed = parseJson(text);
      if (response.ok) {
        return { status: response.status, body: parsed ?? {}, headers: lowerHeaders(response.headers) };
      }
      if (isRetryable(response.status) && attempt < MAX_RETRIES) {
        await this.sleep(retryDelayMs(response));
        continue;
      }
      throw httpError(response.status, parsed, ctx, response.headers.get("request-id") ?? response.headers.get("google-ads-request-id") ?? undefined);
    }
  }

  async *stream(path: string, body: unknown, opts: CallOptions = {}): AsyncIterable<Record<string, unknown>> {
    const ctx = this.errorContext(opts.commandPath);
    const url = this.absoluteUrl(path);
    let response: Response;
    try {
      const headers = await this.headers(opts, url);
      response = await this.fetchImpl(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: this.timeout(opts),
      });
    } catch (error) {
      throw toAxiError(error, ctx);
    }
    if (!response.ok) {
      const text = await response.text();
      throw httpError(response.status, parseJson(text), ctx, response.headers.get("request-id") ?? undefined);
    }
    // Errors inside a 200 stream carry their own status (400 invalid query, 403 authorization, ...).
    const check = (batch: Record<string, unknown>): Record<string, unknown> => {
      if ("error" in batch) {
        const envelope = asRecord(batch["error"]);
        const code = envelope?.["code"];
        throw httpError(typeof code === "number" ? code : 400, batch, ctx);
      }
      return batch;
    };
    if (response.body === null) {
      const parsed = parseJson(await response.text());
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) yield check(parsed as Record<string, unknown>);
      return;
    }
    const parser = new JsonStreamParser();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const batch of parser.push(decoder.decode(value, { stream: true }))) yield check(batch);
      }
      for (const batch of parser.push(decoder.decode())) yield check(batch);
      for (const batch of parser.end()) yield check(batch);
    } catch (error) {
      throw toAxiError(error, ctx);
    } finally {
      reader.cancel().catch(() => undefined);
    }
  }

  /** Resumable session URLs must stay on Google's upload hosts (or the injected test host). */
  private assertUploadHost(location: string): void {
    let parsed: URL;
    try {
      parsed = new URL(location);
    } catch {
      throw new AxiError("Google Ads returned an invalid upload session URL", "API_ERROR");
    }
    const apiHost = new URL(this.baseUrl).hostname;
    const allowed = [apiHost, ...new Set([...(this.deps.allowUploadHosts ?? []), "googleapis.com"])];
    const ok = (parsed.protocol === "https:" || parsed.protocol === new URL(this.baseUrl).protocol) && allowed.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
    if (!ok) {
      throw new AxiError(`Refusing to send credentials to upload session host ${parsed.hostname}`, "VALIDATION_ERROR", [
        "Expected a googleapis.com host or the configured API host",
      ]);
    }
  }

  async upload(sessionPath: string, metadata: Record<string, unknown>, file: UploadFile, opts: CallOptions = {}): Promise<RawResponse> {
    const ctx = this.errorContext(opts.commandPath);
    const sessionUrl = this.absoluteUrl(sessionPath);
    let initiated: Response;
    try {
      const headers = await this.headers(opts, sessionUrl);
      headers.set("x-upload-content-type", file.contentType);
      headers.set("x-upload-content-length", String(file.size));
      initiated = await this.fetchImpl(sessionUrl, { method: "POST", headers, body: JSON.stringify(metadata), signal: this.timeout(opts) });
    } catch (error) {
      throw toAxiError(error, ctx);
    }
    if (!initiated.ok) {
      throw httpError(initiated.status, parseJson(await initiated.text()), ctx, initiated.headers.get("request-id") ?? undefined);
    }
    const location = initiated.headers.get("location");
    if (location === null) {
      const inline = parseJson(await initiated.text());
      if (typeof inline === "object" && inline !== null && "resourceName" in inline) {
        return { status: initiated.status, body: inline, headers: lowerHeaders(initiated.headers) };
      }
      throw new AxiError("Google Ads did not return an upload session URL", "API_ERROR", [
        "The video upload session could not be started; retry or check the file",
      ]);
    }
    await initiated.text();
    this.assertUploadHost(location);

    let uploaded: Response;
    try {
      const headers = await this.headers(opts, location);
      headers.set("content-type", file.contentType);
      headers.set("content-length", String(file.size));
      const nodeStream = createReadStream(file.path);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
      uploaded = await this.fetchImpl(location, {
        method: "PUT",
        headers,
        body: webStream as unknown as BodyInit,
        // Node's fetch needs duplex for stream bodies; the typing lags runtime.
        duplex: "half",
        signal: this.timeout(opts),
      } as RequestInit & { duplex: "half" });
    } catch (error) {
      throw toAxiError(error, ctx);
    }
    const text = await uploaded.text();
    const parsed = parseJson(text);
    if (!uploaded.ok) {
      throw httpError(uploaded.status, parsed, ctx, uploaded.headers.get("request-id") ?? undefined);
    }
    return { status: uploaded.status, body: parsed ?? {}, headers: lowerHeaders(uploaded.headers) };
  }

  async close(): Promise<void> {
    // google-auth-library clients keep no sockets open between calls in a CLI process.
  }
}
