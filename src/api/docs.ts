/**
 * Unauthenticated fetches of Google's public documentation and discovery
 * document (the MCP's `resource://` equivalents). Kept here so `fetch` still
 * lives only under src/api.
 */

export interface FetchedDoc {
  url: string;
  text: string;
  status: number;
}

const DOCS_UA = "Mozilla/5.0 (compatible; google-ads-axi)";

export class DocsError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly url: string,
  ) {
    super(message);
  }
}

export async function fetchDoc(url: string, timeoutMs = 30_000, fetchImpl: typeof fetch = fetch): Promise<FetchedDoc> {
  let response: Response;
  try {
    response = await fetchImpl(url, { headers: { "user-agent": DOCS_UA, accept: "text/plain, text/markdown, application/json" }, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    throw new DocsError(`could not reach ${url}: ${error instanceof Error ? error.message : String(error)}`, 0, url);
  }
  const text = await response.text();
  if (!response.ok) throw new DocsError(`HTTP ${response.status} from ${url}`, response.status, url);
  return { url, text, status: response.status };
}

export const DOCS = {
  metrics: (version = "v26") => `https://developers.google.com/google-ads/api/fields/${version}/metrics.md.txt`,
  segments: (version = "v26") => `https://developers.google.com/google-ads/api/fields/${version}/segments.md.txt`,
  releaseNotes: () => "https://developers.google.com/google-ads/api/docs/release-notes.md.txt",
  discovery: (version = "v26") => `https://googleads.googleapis.com/$discovery/rest?version=${version}`,
};

export interface DiscoverySummary {
  title: string;
  version: string;
  revision: string;
  rootUrl: string;
  resourceCount: number;
  methodCount: number;
  schemaCount: number;
  /** Discovery path -> method count, e.g. customers.campaigns: 2. */
  groups: Array<{ path: string; methods: number }>;
  document?: unknown;
}

export async function fetchDiscovery(version = "v26", fetchImpl: typeof fetch = fetch): Promise<DiscoverySummary> {
  const url = DOCS.discovery(version);
  let response: Response;
  try {
    response = await fetchImpl(url, { headers: { "user-agent": DOCS_UA, accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
  } catch (error) {
    throw new DocsError(`could not reach the discovery document: ${error instanceof Error ? error.message : String(error)}`, 0, url);
  }
  if (!response.ok) throw new DocsError(`HTTP ${response.status} from the discovery document`, response.status, url);
  const doc = (await response.json()) as { title?: string; version?: string; revision?: string; rootUrl?: string; resources?: Record<string, unknown>; schemas?: Record<string, unknown> };
  const groups: Array<{ path: string; methods: number }> = [];
  const walk = (prefix: string, node: Record<string, unknown> | undefined): void => {
    for (const [name, resource] of Object.entries(node ?? {})) {
      const record = typeof resource === "object" && resource !== null ? (resource as Record<string, unknown>) : {};
      const path = prefix ? `${prefix}.${name}` : name;
      const methods = Object.keys((record["methods"] as Record<string, unknown> | undefined) ?? {}).length;
      if (methods > 0) groups.push({ path, methods });
      if (record["resources"]) walk(path, record["resources"] as Record<string, unknown>);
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
