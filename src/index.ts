import { runAxiCli } from "axi-sdk-js";
import type { AxiRenderable } from "./lib/output.js";
import { VERSION } from "./version.js";
import { getCommandContext, closeCommandContext, type CommandContext } from "./context.js";
import { homeCommand } from "./commands/home.js";
import { setupCommand, SETUP_HELP } from "./commands/setup.js";
import { searchCommand, SEARCH_HELP } from "./commands/search.js";
import { fieldsCommand, FIELDS_HELP } from "./commands/fields.js";
import { customersCommand, CUSTOMERS_HELP, OWNED as OWNED_CUSTOMERS } from "./commands/customers.js";
import { campaignsCommand, CAMPAIGNS_HELP, OWNED as OWNED_CAMPAIGNS } from "./commands/campaigns.js";
import { assetsCommand, ASSETS_HELP, OWNED as OWNED_ASSETS } from "./commands/assets.js";
import { labelsCommand, LABELS_HELP, OWNED as OWNED_LABELS } from "./commands/labels.js";
import { negativeKeywordsCommand, NEGATIVE_KEYWORDS_HELP } from "./commands/negative-keywords.js";
import { sharedSetsCommand, SHARED_SETS_HELP } from "./commands/shared-sets.js";
import { resourcesCommand, RESOURCES_HELP } from "./commands/resources.js";
import { referenceCommand, REFERENCE_HELP } from "./commands/reference.js";
import { discoveryCommand, DISCOVERY_HELP } from "./commands/discovery.js";
import { apiCommand, API_HELP } from "./commands/api.js";
import { GROUPS, RESOURCES, type CatalogResource } from "./api/catalog.js";
import { RESOURCE_ALIASES, resolveResource, resolveVerb } from "./engine/catalog.js";
import { resourceCommand, resourceHelp, verbHelp } from "./engine/dispatch.js";
import { CONSOLE_ADS_API, DOCS_SA } from "./lib/env.js";

export const DESCRIPTION =
  "Google Ads for agents - GAQL search and reporting, field metadata, assets, labels, negative keywords, shared negative sets, and every other Google Ads API resource over REST";

type Command = (args: string[], ctx: CommandContext) => Promise<AxiRenderable>;

function withContext(command: Command): (args: string[]) => Promise<AxiRenderable> {
  return (args: string[]) => command(args, getCommandContext());
}

const CURATED: Record<string, { run: Command; help: string; line: string }> = {
  search: { run: searchCommand, help: SEARCH_HELP, line: "search ...                  GAQL reporting: raw --query or --resource/--fields/--where, flat TOON rows" },
  fields: { run: fieldsCommand, help: FIELDS_HELP, line: "fields <resource>|search|get  selectable / filterable / sortable fields; never guess" },
  customers: { run: customersCommand, help: CUSTOMERS_HELP, line: "customers list|get|clients  accessible accounts, details, accounts under a manager" },
  campaigns: { run: campaignsCommand, help: CAMPAIGNS_HELP, line: "campaigns list|get ...       campaigns with optional metrics; mutate via the generic engine" },
  assets: { run: assetsCommand, help: ASSETS_HELP, line: "assets list|get|create|upload-video   typed asset creation, resumable video uploads" },
  labels: { run: labelsCommand, help: LABELS_HELP, line: "labels list|create|update|remove|attach|detach   labels and associations" },
  "negative-keywords": { run: negativeKeywordsCommand, help: NEGATIVE_KEYWORDS_HELP, line: "negative-keywords list|add|remove   campaign / ad group / shared set negatives with guardrails" },
  "shared-sets": { run: sharedSetsCommand, help: SHARED_SETS_HELP, line: "shared-sets list|create|rename|remove|attach|detach|attach-account|detach-account" },
  resources: { run: resourcesCommand, help: RESOURCES_HELP, line: "resources                  every API resource this CLI covers, grouped" },
  reference: { run: referenceCommand, help: REFERENCE_HELP, line: "reference metrics|segments|release-notes   parsed documentation" },
  discovery: { run: discoveryCommand, help: DISCOVERY_HELP, line: "discovery                  live discovery document summary" },
  api: { run: apiCommand, help: API_HELP, line: "api get|post|patch|delete   raw REST escape hatch" },
};

/** Extra spellings for curated commands. */
export const COMMAND_ALIASES: Record<string, string> = {
  query: "search",
  gaql: "search",
  "negative-keyword": "negative-keywords",
  negativeKeywords: "negative-keywords",
  "negative_keywords": "negative-keywords",
  negatives: "negative-keywords",
  "negative-keywords-add": "negative-keywords",
  "shared-negative-sets": "shared-sets",
  sharedNegativeSets: "shared-sets",
  "shared_negative_sets": "shared-sets",
  "negative-sets": "shared-sets",
  sharedsets: "shared-sets",
  "shared-set": "shared-sets",
  "asset": "assets",
  label: "labels",
  campaign: "campaigns",
  customer: "customers",
  field: "fields",
  "google-ads-fields": "fields",
  refs: "reference",
  docs: "reference",
  "release-notes": "reference",
};

/** Subcommands each curated command documents in its own help text. */
const CURATED_SUBS: Record<string, readonly string[]> = {
  customers: OWNED_CUSTOMERS,
  campaigns: OWNED_CAMPAIGNS,
  assets: OWNED_ASSETS,
  labels: OWNED_LABELS,
  fields: ["resources", "search", "get"],
};

/** Curated commands that own a catalog resource (with generic fallback inside). */
const CURATED_BY_RESOURCE: Record<string, string> = {
  customers: "customers",
  campaigns: "campaigns",
  assets: "assets",
  labels: "labels",
  googleAdsFields: "fields",
};

function genericHelpLines(): string[] {
  const lines: string[] = [];
  const byGroup = new Map<string, CatalogResource[]>();
  for (const res of RESOURCES) {
    if (res.r in CURATED_BY_RESOURCE) continue;
    const list = byGroup.get(res.group) ?? [];
    list.push(res);
    byGroup.set(res.group, list);
  }
  for (const [id, name] of GROUPS) {
    const items = byGroup.get(id);
    if (items === undefined || items.length === 0) continue;
    lines.push(`  ${name.padEnd(34)} ${items.map((res) => res.r).join(", ")}`);
  }
  return lines;
}

const TOP_LEVEL_HELP = `google-ads-axi - ${DESCRIPTION}

curated commands (friendlier flags, summaries, and guardrails):
${Object.values(CURATED)
  .map((c) => `  ${c.line}`)
  .join("\n")}
  setup hooks|status|remove  ambient session context for Claude Code / Codex / OpenCode

generic resources - every Google Ads REST method: \`google-ads-axi <resource> <verb>\`
  mutate --operations <json> (--dry-run | --confirm) | <custom verb> [--body <json>] [--set k=v] | list | get
  \`google-ads-axi <resource> --help\` lists verbs, request fields, and gating.
${genericHelpLines().join("\n")}

global flags: --help, -v/--version, update (self-update)

auth: GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json (or any Application Default
Credentials). Add the service account's email as a user on the Google Ads account (${DOCS_SA}).
GOOGLE_ADS_ACCESS_TOKEN accepts a pre-minted token instead. Developer tokens were sunset on
2026-09-09 (GOOGLE_ADS_DEVELOPER_TOKEN is optional and ignored); API access - Test, Explorer,
Basic, Standard - is granted per Google Cloud project of these credentials:
${CONSOLE_ADS_API}

customer: --customer <id>, else GOOGLE_ADS_CUSTOMER_ID, else auto when the credentials see
exactly one account. --login-customer-id <id> (or GOOGLE_ADS_LOGIN_CUSTOMER_ID) when acting
through a manager account.

safety: generic mutations need --confirm (and accept --dry-run = the API's validateOnly);
curated mutations (assets create / upload-video, labels, negative-keywords, shared-sets) use
propose-and-confirm: run once to validate and get a checksum, rerun with --confirm --checksum.
GOOGLE_ADS_READ_ONLY=true refuses every write locally.

run \`google-ads-axi <command> --help\` for a command reference.`;

const COMMAND_HELP: Record<string, string> = Object.fromEntries(Object.entries(CURATED).map(([name, entry]) => [name, entry.help]));
COMMAND_HELP["setup"] = SETUP_HELP;

const commands: Record<string, (args: string[]) => Promise<AxiRenderable>> = {};
for (const [name, entry] of Object.entries(CURATED)) commands[name] = withContext(entry.run);
commands["setup"] = (args: string[]) => setupCommand(args);

// googleAds: search / searchStream go through the friendly search command; mutate stays generic.
const googleAdsResource = RESOURCES.find((res) => res.r === "googleAds");
if (googleAdsResource !== undefined) {
  const generic = resourceCommand(googleAdsResource);
  commands["googleAds"] = withContext(async (args, ctx) => {
    const verb = args[0];
    if (verb === "search" || verb === "searchStream" || verb === "search-stream") return searchCommand(args.slice(1), ctx);
    return generic(args, ctx);
  });
}

for (const res of RESOURCES) {
  const owner = CURATED_BY_RESOURCE[res.r];
  if (owner !== undefined) {
    if (!(res.r in commands)) commands[res.r] = commands[owner] ?? withContext(resourceCommand(res));
    continue;
  }
  if (!(res.r in commands)) commands[res.r] = withContext(resourceCommand(res));
}
for (const [alias, key] of Object.entries(RESOURCE_ALIASES)) {
  if (alias in commands) continue;
  const target = commands[key] ?? commands[CURATED_BY_RESOURCE[key] ?? ""];
  if (target !== undefined) commands[alias] = target;
}
for (const [alias, key] of Object.entries(COMMAND_ALIASES)) {
  if (alias in commands) continue;
  const target = commands[key];
  if (target !== undefined) commands[alias] = target;
}

/** Commands the packaged skill must document (curated + aliases, not the generic catalog). */
export const COMMAND_NAMES: readonly string[] = [...Object.keys(CURATED), "setup", ...Object.keys(COMMAND_ALIASES)];

export function getCommandHelp(command: string, args: readonly string[] = []): string | null {
  const curatedKey = COMMAND_ALIASES[command] ?? command;
  const curated = COMMAND_HELP[curatedKey];
  const res = resolveResource(command);
  // `<resource> <verb> --help` gets that verb's usage, request fields, and reference link; the curated
  // subcommands (list / get / create / ...) stay on the curated help, which documents them.
  const verbArg = args[0];
  if (res !== undefined && verbArg !== undefined && !verbArg.startsWith("-") && !(CURATED_SUBS[curatedKey] ?? []).includes(verbArg)) {
    const method = resolveVerb(res, verbArg);
    if (method !== undefined) return verbHelp(res, method);
  }
  if (curated !== undefined) {
    return res !== undefined && CURATED_BY_RESOURCE[res.r] === curatedKey ? `${curated}${genericVerbsAppendix(res)}` : curated;
  }
  if (res !== undefined) {
    const owner = CURATED_BY_RESOURCE[res.r];
    if (owner !== undefined && COMMAND_HELP[owner] !== undefined) return `${COMMAND_HELP[owner]}${genericVerbsAppendix(res)}`;
    return resourceHelp(res);
  }
  return null;
}

/** Every API verb for a curated-owned resource, so generic pass-through stays discoverable. */
function genericVerbsAppendix(res: CatalogResource): string {
  const verbs = res.methods.map((m) => `  ${m.m.padEnd(28)} ${m.d ?? ""}`).join("\n");
  return `\n\nall API verbs for ${res.r}, available through the generic engine (\`google-ads-axi ${res.r} <verb>\` with\n--body, --set, --operations, --confirm / --dry-run as the verb needs):\n${verbs}`;
}

export async function main(): Promise<void> {
  try {
    await runAxiCli<CommandContext>({
      description: DESCRIPTION,
      version: VERSION,
      topLevelHelp: TOP_LEVEL_HELP,
      getCommandHelp: (command: string) => getCommandHelp(command, process.argv.slice(3)),
      home: withContext(homeCommand),
      commands,
    });
  } finally {
    await closeCommandContext();
  }
}

// Direct execution (node dist/index.js) instead of the bin wrapper.
if (process.argv[1]?.endsWith("index.js")) {
  await main();
}
