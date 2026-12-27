/**
 * Unauthenticated fetches of Google's public documentation and discovery
 * document (the MCP's `resource://` equivalents). Kept here so `fetch` still
 * lives only under src/api.
 */
const DOCS_UA = "Mozilla/5.0 (compatible; google-ads-axi)";
export class DocsError extends Error {
    status;
    url;
    constructor(message, status, url) {
        super(message);
        this.status = status;
        this.url = url;
    }
}
export async function fetchDoc(url, timeoutMs = 30_000, fetchImpl = fetch) {
    let response;
    try {
        response = await fetchImpl(url, { headers: { "user-agent": DOCS_UA, accept: "text/plain, text/markdown, application/json" }, signal: AbortSignal.timeout(timeoutMs) });
    }
    catch (error) {
        throw new DocsError(`could not reach ${url}: ${error instanceof Error ? error.message : String(error)}`, 0, url);
    }
    const text = await response.text();
    if (!response.ok)
        throw new DocsError(`HTTP ${response.status} from ${url}`, response.status, url);
    return { url, text, status: response.status };
}
export const DOCS = {
    metrics: (version = "v26") => `https://developers.google.com/google-ads/api/fields/${version}/metrics.md.txt`,
    segments: (version = "v26") => `https://developers.google.com/google-ads/api/fields/${version}/segments.md.txt`,
    releaseNotes: () => "https://developers.google.com/google-ads/api/docs/release-notes.md.txt",
    discovery: (version = "v26") => `https://googleads.googleapis.com/$discovery/rest?version=${version}`,
};
export async function fetchDiscovery(version = "v26", fetchImpl = fetch) {
    const url = DOCS.discovery(version);
    let response;
    try {
        response = await fetchImpl(url, { headers: { "user-agent": DOCS_UA, accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
    }
    catch (error) {
        throw new DocsError(`could not reach the discovery document: ${error instanceof Error ? error.message : String(error)}`, 0, url);
    }
    if (!response.ok)
        throw new DocsError(`HTTP ${response.status} from the discovery document`, response.status, url);
    const doc = (await response.json());
    const groups = [];
    const walk = (prefix, node) => {
        for (const [name, resource] of Object.entries(node ?? {})) {
            const record = typeof resource === "object" && resource !== null ? resource : {};
            const path = prefix ? `${prefix}.${name}` : name;
            const methods = Object.keys(record["methods"] ?? {}).length;
            if (methods > 0)
                groups.push({ path, methods });
            if (record["resources"])
                walk(path, record["resources"]);
        }
    };
    walk("", doc.resources);
    groups.sort((a, b) => b.methods - a.methods || a.path.localeCompare(b.path));
    return {
        title: doc.title ?? "Google Ads API",
        version: doc.version ?? version,
        revision: doc.revision ?? "",
        rootUrl: doc.rootUrl ?? "",
        resourceCount: groups.length,
        methodCount: groups.reduce((n, g) => n + g.methods, 0),
        schemaCount: Object.keys(doc.schemas ?? {}).length,
        groups,
        document: doc,
    };
}
