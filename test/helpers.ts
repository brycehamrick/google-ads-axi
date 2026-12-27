import { AxiError } from "axi-sdk-js";
import type { GoogleAdsClient } from "../src/api/client.js";
import type { HttpVerb } from "../src/api/catalog.js";
import type { CommandContext } from "../src/context.js";
import type { GoogleAdsConfig } from "../src/lib/env.js";

/**
 * Fake transport: records every call and lets a responder script payloads.
 * No network access, ever. Stream calls can be scripted either as decoded
 * batches (`stream`) or as raw wire text (`streamText`, used by rest tests).
 */

export interface FakeCall {
  kind: "request" | "stream" | "upload";
  method: HttpVerb | "STREAM" | "UPLOAD";
  path: string;
  body: unknown;
  /** The file passed to upload(), when kind is upload. */
  file?: { path: string; size: number; contentType: string };
}

export interface FakeResponse {
  body?: unknown;
  status?: number;
  headers?: Record<string, string>;
  /** Decoded batches for a stream call. */
  stream?: Array<Record<string, unknown>>;
  error?: AxiError;
}

export type Responder = (call: FakeCall, index: number) => FakeResponse | undefined;

export const TEST_CONFIG: GoogleAdsConfig = {
  credentialsPath: "/fake/service-account.json",
  credentialType: "service_account",
  secrets: ["fake-private-key", "fake-project-id", "fake-dev-token"],
  apiUrl: "https://googleads.googleapis.com",
  apiVersion: "v26",
  developerToken: "fake-dev-token",
  customerId: "1234567890",
  readOnly: false,
  timeoutMs: 30_000,
};

/** Default responder: one accessible customer, empty search results, empty mutate results. */
export function defaultResponder(call: FakeCall): FakeResponse {
  if (call.path === "customers:listAccessibleCustomers") return { body: { resourceNames: ["customers/1234567890"] } };
  if (call.kind === "stream") return { stream: [{ results: [], fieldMask: "" }] };
  if (call.path.endsWith(":mutate")) return { body: { results: [] } };
  return { body: {} };
}

export function contextFor(responder: Responder = defaultResponder, config: Partial<GoogleAdsConfig> = {}): { ctx: CommandContext; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  const answer = (call: FakeCall): FakeResponse => {
    calls.push(call);
    const response = responder(call, calls.length - 1) ?? defaultResponder(call);
    if (response.error !== undefined) throw response.error;
    return response;
  };
  const client: GoogleAdsClient = {
    request: async (method, path, body) => {
      const response = answer({ kind: "request", method, path, body });
      return { status: response.status ?? 200, body: response.body ?? {}, headers: response.headers ?? {} };
    },
    stream: async function* (path, body) {
      const response = answer({ kind: "stream", method: "STREAM", path, body });
      for (const batch of response.stream ?? []) yield batch;
    },
    upload: async (path, metadata, file) => {
      const response = answer({ kind: "upload", method: "UPLOAD", path, body: metadata, file });
      return { status: response.status ?? 200, body: response.body ?? {}, headers: response.headers ?? {} };
    },
    close: async () => undefined,
  };
  return { ctx: { config: { ...TEST_CONFIG, ...config }, client }, calls };
}

export function unauthenticatedContext(): CommandContext {
  const config: GoogleAdsConfig = { secrets: [], apiUrl: TEST_CONFIG.apiUrl, apiVersion: "v26", readOnly: false, timeoutMs: 1000 };
  const refuse = async (): Promise<never> => {
    throw new Error("unauthenticated context must not reach the client");
  };
  return {
    config,
    client: {
      request: refuse,
      stream: refuse as () => AsyncIterable<Record<string, unknown>>,
      upload: refuse,
      close: async () => undefined,
    },
  };
}

export function out(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`expected a record, got ${typeof value}`);
  }
  return value as Record<string, unknown>;
}

export function rows(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? (value as Array<Record<string, unknown>>) : [];
}

export function helpOf(value: unknown): string {
  const help = out(value)["help"];
  return Array.isArray(help) ? help.join("\n") : String(help ?? "");
}

/** First stream call's query (the GAQL text). */
export function firstQuery(calls: FakeCall[]): string {
  const call = calls.find((c) => c.kind === "stream" || c.path.endsWith("googleAds:search"));
  const body = call?.body as Record<string, unknown> | undefined;
  return typeof body?.["query"] === "string" ? body["query"] : "";
}

export function queries(calls: FakeCall[]): string[] {
  return calls
    .filter((c) => c.kind === "stream" || c.path.endsWith("googleAds:search"))
    .map((c) => (c.body as Record<string, unknown>)?.["query"])
    .filter((q): q is string => typeof q === "string");
}

export function mutateCalls(calls: FakeCall[], suffix = ":mutate"): FakeCall[] {
  return calls.filter((c) => c.kind === "request" && c.path.endsWith(suffix));
}

/** A GAQL batch: `batch(row)` or `batch([row, row], "field,mask")`. */
export function batch(rowsList: Record<string, unknown> | Array<Record<string, unknown>>, fieldMask?: string): Record<string, unknown> {
  return { results: Array.isArray(rowsList) ? rowsList : [rowsList], fieldMask: fieldMask ?? "" };
}
