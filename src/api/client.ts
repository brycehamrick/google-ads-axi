import type { HttpVerb } from "./catalog.js";

/**
 * The narrow transport contract every command depends on. The real
 * implementation is src/api/rest.ts; tests inject a fake that records calls
 * and replays payloads. Commands never touch fetch or google-auth-library.
 *
 * Paths are relative to the API version root (`/v26/`), e.g.
 * `customers/1234567890/googleAds:search`.
 */

export interface CallOptions {
  timeoutMs?: number;
  /** CLI path used in error suggestions, e.g. "google-ads-axi campaigns mutate". */
  commandPath?: string;
  /** Overrides login-customer-id for this call (else config default). */
  loginCustomerId?: string;
  /** linked-customer-id header (partners acting on a linked account). */
  linkedCustomerId?: string;
}

export interface RawResponse {
  status: number;
  body: unknown;
  /** Lower-cased response header names. */
  headers: Record<string, string>;
}

export interface UploadFile {
  path: string;
  size: number;
  contentType: string;
}

export interface GoogleAdsClient {
  /** One REST call. Non-2xx responses throw a mapped AxiError. */
  request(method: HttpVerb, path: string, body?: unknown, opts?: CallOptions): Promise<RawResponse>;
  /** Server-streaming POST (googleAds:searchStream): yields each decoded batch. */
  stream(path: string, body: unknown, opts?: CallOptions): AsyncIterable<Record<string, unknown>>;
  /** Resumable media upload: start a session with `metadata`, then PUT the file. */
  upload(sessionPath: string, metadata: Record<string, unknown>, file: UploadFile, opts?: CallOptions): Promise<RawResponse>;
  close(): Promise<void>;
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

export function asRecords(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null && !Array.isArray(item))
    : [];
}

export type { HttpVerb };
