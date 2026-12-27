import { resolveConfig } from "./lib/env.js";
import { RestGoogleAdsClient } from "./api/rest.js";
export function createCommandContext(deps = {}, env = process.env) {
    const config = resolveConfig(env, deps.apiVersion);
    let client;
    const lazy = {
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
let cached;
export function getCommandContext() {
    cached ??= createCommandContext();
    return cached;
}
export async function closeCommandContext() {
    const ctx = cached;
    cached = undefined;
    await ctx?.client.close();
}
