import { AxiError } from "axi-sdk-js";
import type { AxiRenderable } from "../lib/output.js";
import { renderResult } from "../lib/output.js";
import { parseFlags, requireString, type FlagDefinition } from "../lib/args.js";
import { DocsError, fetchDiscovery } from "../api/docs.js";
import { API_VERSION, CATALOG_SOURCE, DISCOVERY_REVISION } from "../api/catalog.js";

export const DISCOVERY_HELP = `google-ads-axi discovery - the live Google Ads API discovery document

usage:
  discovery [--json] [--full] [--version v26]

The discovery document describes the API surface (resources, methods, schemas).
This CLI's static catalog is generated from it; compare revisions to see whether
\`npm run catalog:fetch\` would change anything. No credentials needed.

examples:
  google-ads-axi discovery
  google-ads-axi discovery --full --json > discovery-v26.json   (several MB)`;

const FLAGS: Record<string, FlagDefinition> = { json: { type: "boolean" }, full: { type: "boolean" }, version: { type: "string" } };

export async function discoveryCommand(args: string[]): Promise<AxiRenderable> {
  const commandPath = "google-ads-axi discovery";
  const { values, positionals } = parseFlags(args, commandPath, FLAGS);
  if (positionals.length > 0) throw new AxiError(`${commandPath}: unexpected argument: ${positionals.join(" ")}`, "VALIDATION_ERROR");
  const version = requireString(values, "version", commandPath) ?? API_VERSION;
  if (!/^v\d+$/.test(version)) throw new AxiError(`${commandPath}: --version must look like v26`, "VALIDATION_ERROR");
  let summary;
  try {
    summary = await fetchDiscovery(version);
  } catch (error) {
    const doc = error as DocsError;
    throw new AxiError(`Discovery fetch failed: ${doc.message}`, "NETWORK_ERROR", ["Check your connection and try again", doc.url]);
  }
  if (values["full"] === true) {
    return values["json"] === true ? JSON.stringify(summary.document, null, 2) : { result: "use --full --json to print the whole document (several MB)", revision: summary.revision };
  }
  const out: Record<string, unknown> = {
    title: summary.title,
    version: summary.version,
    revision: summary.revision,
    resources: summary.resourceCount,
    methods: summary.methodCount,
    schemas: summary.schemaCount,
    catalog_source: CATALOG_SOURCE,
    ...(summary.revision !== DISCOVERY_REVISION ? { catalog_stale: `the committed catalog is from revision ${DISCOVERY_REVISION}; run \`npm run catalog:fetch && npm run catalog:generate\` to refresh` } : { catalog_current: true }),
  };
  if (values["json"] === true) {
    return JSON.stringify({ ...out, groups: summary.groups }, null, 2);
  }
  out["top_groups"] = summary.groups.slice(0, 12).map((g) => ({ path: g.path, methods: g.methods }));
  out["help"] = [
    `Offline catalog: \`google-ads-axi resources\` (${summary.version} rev ${DISCOVERY_REVISION})`,
    "Document: https://googleads.googleapis.com/$discovery/rest?version=" + summary.version,
  ];
  return renderResult(out, false);
}
