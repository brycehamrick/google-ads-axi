import { resolveConfig, type GoogleAdsConfig } from "./lib/env.js";
import { RestGoogleAdsClient, type RestDeps } from "./api/rest.js";
import type { GoogleAdsClient } from "./api/client.js";

/**
 * Shared command context. The transport is created lazily on first use so
 * `--help`, version probing, and the unauthenticated home view never load
 * google-auth-library. Tests construct their own context with a fake client.
 */

export interface CommandContext {
  config: GoogleAdsConfig;
  client: GoogleAdsClient;
  /** Cached accessible-customers lookup (per process) for auto-detection. */
  accessibleCustomers?: Promise<string[]>;
}

export function createCommandContext(deps: RestDeps = {}, env: NodeJS.ProcessEnv = process.env): CommandContext {
  const config = resolveConfig(env, deps.apiVersion);
  let client: GoogleAdsClient | undefined;
  const lazy: GoogleAdsClient = {
    request: (method, path, body, opts) => (client ??= RestGoogleAdsClient.create(config, deps)).request(method, path, body, opts),
    stream: (path, body, opts) => {
      client ??= RestGoogleAdsClient.create(config, deps);
      return client.stream(path, body, opts);
    },
    upload: (sessionPath, metadata, file, opts) => (client ??= RestGoogleAdsClient.create(config, deps)).upload(sessionPath, metadata, file, opts),
    close: async () => {
      client = undefined;
    },
  };
  return { config, client: lazy };
}

let cached: CommandContext | undefined;

export function getCommandContext(): CommandContext {
  cached ??= createCommandContext();
  return cached;
}

export async function closeCommandContext(): Promise<void> {
  const ctx = cached;
  cached = undefined;
  await ctx?.client.close();
}
