#!/usr/bin/env node
/**
 * Generates src/api/catalog.ts and docs/API-COVERAGE.md from the committed
 * discovery snapshot (scripts/discovery/<version>.json, written by
 * scripts/fetch-discovery.mjs). Offline and deterministic, so CI can fail on
 * drift (`npm run catalog:check`) without touching the network.
 *
 *   node scripts/generate-catalog.mjs          # regenerate + write docs
 *   node scripts/generate-catalog.mjs --check  # exit 1 if committed files drift
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const discoveryDir = join(root, "scripts", "discovery");
const snapshots = readdirSync(discoveryDir).filter((f) => /^v\d+\.json$/.test(f)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
if (snapshots.length === 0) {
  console.error("no discovery snapshot in scripts/discovery/ - run `npm run catalog:fetch` first");
  process.exit(1);
}
const snapshot = JSON.parse(readFileSync(join(discoveryDir, snapshots[0]), "utf8"));

/** Groups shown in --help, docs, and `google-ads-axi resources`. Order matters. */
const GROUPS = [
  ["account", "Account & access"],
  ["campaigns", "Campaigns, budgets & bidding"],
  ["ad-groups", "Ad groups & ads"],
  ["assets", "Assets & asset groups"],
  ["audiences", "Audiences & user lists"],
  ["conversions", "Conversions & uploads"],
  ["automation", "Automation (batch jobs, operations, recommendations)"],
  ["local-services", "Local Services"],
  ["reporting", "Reporting (GAQL)"],
  ["planning", "Planning, keyword plans & benchmarks"],
  ["reference", "Reference data & metadata"],
  ["other", "Other"],
];

/**
 * POST verbs that compute or read rather than mutate: they skip --confirm.
 * Everything else that is not a GET needs --confirm and is refused under
 * GOOGLE_ADS_READ_ONLY. `generatePMaxDraftCampaign` creates a draft campaign
 * on purpose and is deliberately absent here.
 */
const READ_LIKE_VERB =
  /^(search|searchStream|listAccessibleCustomers|listResults|listBenchmarks\w*|listPlannable\w*|listInsightsEligibleDates|searchAudienceInsightsAttributes|suggest\w*|generate(?!PMaxDraftCampaign)\w+|fetch\w*|quote\w*|wait|check\w*)$/;

const pascal = (s) => s[0].toUpperCase() + s.slice(1);
const splitWords = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");

const LABEL_FIXES = {
  campaigns: "Campaigns",
  adGroups: "Ad Groups",
  adGroupAds: "Ad Group Ads",
  ads: "Ads",
  Goals: "Goals",
  googleAds: "Google Ads Service (GAQL search / grouped mutate)",
  googleAdsFields: "Google Ads Fields (queryable field metadata)",
  planning: "Planning & benchmarks (API root, no customer)",
  youTubeVideoUploads: "YouTube Video Uploads",
  multiPartyAuthReview: "Multi-party Auth Review",
  thirdPartyAppAnalyticsLinks: "Third-party App Analytics Links",
  customerSkAdNetworkConversionValueSchemas: "Customer SKAdNetwork Conversion Value Schemas",
  CampaignGoalConfigs: "Campaign Goal Configs",
  CustomerCustomizers: "Customer Customizers",
  AdGroupCriterionCustomizers: "Ad Group Criterion Customizers",
  incentives: "Incentives",
  batchJobs: "Batch Jobs",
  paymentsAccounts: "Payments Accounts",
  smartCampaignSettings: "Smart Campaign Settings",
  localServices: "Local Services",
  localServicesLeads: "Local Services Leads",
  reservations: "Reservations",
  offlineUserDataJobs: "Offline User Data Jobs",
  productLinks: "Product Links",
  productLinkInvitations: "Product Link Invitations",
  dataLinks: "Data Links",
  assetGenerations: "Asset Generations (AI text / image)",
  experimentArms: "Experiment Arms",
  biddingDataExclusions: "Bidding Data Exclusions",
  biddingSeasonalityAdjustments: "Bidding Seasonality Adjustments",
  customizerAttributes: "Customizer Attributes",
  campaignGroups: "Campaign Groups",
  audiences: "Audiences",
  userLists: "User Lists",
  sharedCriteria: "Shared Criteria",
  sharedSets: "Shared Sets",
  campaignSharedSets: "Campaign Shared Sets",
  customerNegativeCriteria: "Customer Negative Criteria",
  campaignDrafts: "Campaign Drafts",
  experiments: "Experiments",
  operations: "Long-running Operations",
  recommendations: "Recommendations",
  recommendationSubscriptions: "Recommendation Subscriptions",
};

function labelFor(key) {
  if (LABEL_FIXES[key]) return LABEL_FIXES[key];
  return pascal(splitWords(key).replace(/\bPmax\b/g, "PMax").replace(/\bSkad\b/g, "SKAd").replace(/\bYoutube\b/g, "YouTube"));
}

function paramsOf(method) {
  return (method.params ?? []).map((p) => {
    const bare = p.pattern === "^[^/]+$";
    const collection = p.pattern?.match(/^\^customers\/\[\^\/\]\+\/(\w+)\/\[\^\/\]\+\$$/)?.[1];
    const out = { n: p.n, full: !bare };
    if (collection) out.c = collection;
    return out;
  });
}

const resources = snapshot.resources
  .map((res) => ({
    r: res.key,
    path: res.path,
    label: labelFor(res.key),
    group: res.group ?? "other",
    methods: res.methods.map((m) => {
      const out = {
        id: m.id,
        m: m.name,
        a: m.aliases,
        d: m.description,
        h: m.httpMethod,
        p: m.flatPath,
        params: paramsOf(m),
        q: m.query,
        req: m.request,
        res: m.response,
        f: (m.fields ?? []).map((f) => ({ n: f.n, t: f.t, d: f.d, e: f.e })),
        paged: m.paged ? true : undefined,
        media: m.media,
        write: m.httpMethod !== "GET" && !READ_LIKE_VERB.test(m.name),
        validate: (m.fields ?? []).some((f) => f.n === "validateOnly") ? true : undefined,
      };
      return out;
    }),
  }))
  .sort((a, b) => {
    const rank = Object.fromEntries(GROUPS.map(([id], i) => [id, i]));
    return (rank[a.group] ?? 99) - (rank[b.group] ?? 99) || a.r.localeCompare(b.r);
  });

/** Drop absent optionals, but keep `false` flags and the required `params` / `f` arrays. */
const stripEmpty = (key, value) => {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value) && value.length === 0 && ["a", "e", "accept"].includes(key)) return undefined;
  return value;
};
const methodCount = resources.reduce((n, r) => n + r.methods.length, 0);
const readLikePost = resources.flatMap((r) => r.methods).filter((m) => m.h !== "GET" && !m.write).map((m) => m.m).sort();
const sortValues = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

const ts = `/**
 * GENERATED FILE - do not edit by hand.
 *
 * Source: the Google Ads API ${snapshot.version} REST discovery document
 * (revision ${snapshot.revision}), trimmed into scripts/discovery/${snapshot.version}.json by
 * \`npm run catalog:fetch\`. Regenerate with \`npm run catalog:generate\`
 * (CI fails on drift via \`npm run catalog:check\`).
 *
 * Every REST method in the API is represented: \`google-ads-axi <resource> <verb>\`
 * dispatches through this table, so the generic engine covers the whole API.
 */

export type HttpVerb = "GET" | "POST" | "PATCH" | "DELETE";

export interface CatalogParam {
  /** Request field the path placeholder binds to, e.g. customerId or adGroupAd. */
  n: string;
  /** True when the placeholder expects a full resource name (bare ids are expanded). */
  full: boolean;
  /** Collection used to expand a bare id into a resource name, e.g. adGroupAds. */
  c?: string;
}

export interface CatalogField {
  /** Request field name (proto JSON camelCase; snake_case is accepted too). */
  n: string;
  /** Type: a primitive, a message name, or array<...>. */
  t: string;
  /** First sentence of the field documentation. */
  d?: string;
  /** Enum values when the field is an enum. */
  e?: string[];
}

export interface CatalogMedia {
  accept: string[];
  /** Resumable upload session path (relative to the API root). */
  resumable?: string;
  simple?: string;
  maxBytes?: number;
}

export interface CatalogMethod {
  /** Discovery id, e.g. googleads.customers.campaigns.mutate. */
  id: string;
  /** CLI verb (the RPC name): mutate, search, generateKeywordIdeas, ... */
  m: string;
  /** Extra spellings that resolve to this verb. */
  a?: string[];
  /** First sentence of the method documentation. */
  d?: string;
  h: HttpVerb;
  /** Path template relative to the API version, e.g. customers/{customersId}/campaigns:mutate. */
  p: string;
  params: CatalogParam[];
  /** Query-parameter names (GET verbs: pageToken, pageSize, ...). */
  q?: string[];
  /** Request / response message short names. */
  req?: string;
  res?: string;
  /** Top-level request fields (excluding path-bound ones). */
  f: CatalogField[];
  /** Request carries pageToken. */
  paged?: true;
  /** Media upload (resumable) metadata. */
  media?: CatalogMedia;
  /** Needs --confirm and is refused under GOOGLE_ADS_READ_ONLY. */
  write: boolean;
  /** Request carries validateOnly, so --dry-run is available. */
  validate?: true;
}

export interface CatalogResource {
  /** REST collection key, exactly as the discovery document names it. */
  r: string;
  /** Discovery path of the resource (customers.campaigns, googleAdsFields, ...). */
  path: string;
  label: string;
  group: string;
  methods: CatalogMethod[];
}

export const API_VERSION = ${JSON.stringify(snapshot.version)};
export const DISCOVERY_REVISION = ${JSON.stringify(snapshot.revision)};
export const CATALOG_SOURCE = ${JSON.stringify(`Google Ads API ${snapshot.version} discovery revision ${snapshot.revision}`)};

/** Groups in display order. */
export const GROUPS: Array<[string, string]> = ${JSON.stringify(GROUPS, null, 2)};

/** POST verbs that read or compute (no --confirm). Exported for docs and tests. */
export const READ_LIKE_POST_VERBS: readonly string[] = ${JSON.stringify(readLikePost, null, 2)};

export const RESOURCES: CatalogResource[] = ${JSON.stringify(resources, stripEmpty, 2)};

export const RESOURCES_BY_KEY: ReadonlyMap<string, CatalogResource> = new Map(RESOURCES.map((r) => [r.r, r]));

export const METHOD_BY_ID: ReadonlyMap<string, { resource: CatalogResource; method: CatalogMethod }> = new Map(
  RESOURCES.flatMap((resource) => resource.methods.map((method) => [method.id, { resource, method }] as const)),
);
`;

// ---- docs/API-COVERAGE.md ----
const verbsOf = (v) => resources.reduce((n, r) => n + r.methods.filter((m) => m.m === v).length, 0);
const writeCount = resources.reduce((n, r) => n + r.methods.filter((m) => m.write).length, 0);
const pagedCount = resources.reduce((n, r) => n + r.methods.filter((m) => m.paged).length, 0);
const validateCount = resources.reduce((n, r) => n + r.methods.filter((m) => m.validate).length, 0);
const customVerbs = methodCount - verbsOf("mutate") - verbsOf("list") - verbsOf("get") - verbsOf("create") - verbsOf("update") - verbsOf("remove") - verbsOf("delete");
const md = [];
md.push("# API coverage");
md.push("");
md.push(`Generated from the Google Ads API ${snapshot.version} discovery document (revision ${snapshot.revision}) by \`npm run catalog:generate\` - do not edit by hand.`);
md.push("");
md.push("`google-ads-axi` exposes every Google Ads REST method through a catalog-driven generic");
md.push("engine, then layers friendlier commands over the ones agents use most. Every row");
md.push("below is callable today:");
md.push("");
md.push("```");
md.push("google-ads-axi <resource> <verb> [--customer <id>] [--body <json>] [--set k=v] [--operations <json>]");
md.push("google-ads-axi <resource> --help                       # verbs, request fields, gating");
md.push("google-ads-axi resources                                # the catalog itself, grouped");
md.push("```");
md.push("");
md.push(`- **${resources.length} resources**, **${methodCount} REST methods**`);
md.push(`- ${verbsOf("mutate")} \`mutate\` endpoints (one per collection), ${customVerbs} other custom verbs, ${verbsOf("list")} list / ${verbsOf("get")} get`);
md.push(`- ${writeCount} mutating verbs - every one requires \`--confirm\`, is refused locally under \`GOOGLE_ADS_READ_ONLY=true\`, and ${validateCount} of them accept \`--dry-run\` (the API's \`validateOnly\` dry run)`);
md.push(`- ${pagedCount} paged verbs (\`--page-token\`, \`--page-size\`)`);
md.push(`- ${readLikePost.length} POST verbs that only read or compute (search, suggestions, forecasts, generate*) and need no \`--confirm\``);
md.push("");
md.push("## Conventions");
md.push("");
md.push("| Generic verb | What it does |");
md.push("| --- | --- |");
md.push("| `<resource> mutate --body <json> [--dry-run] --confirm` | POST `<collection>:mutate`; body is the request message (`operations`, `partialFailure`, `responseContentType`). `--operations <json-array>` is a shortcut for `{\"operations\": [...]}`. `--dry-run` sets `validateOnly: true` (server-side validation, no changes, no `--confirm`). |");
md.push("| `<resource> <custom verb> --body <json>` / `--set k=v` | any other method; `--set` takes individual request fields (JSON-typed values). Read-like verbs over POST (suggestions, forecasts, generate*) need no `--confirm`. |");
md.push("| `<resource> <verb> <id>` / `--id <id>` | verbs bound to a single item (`promote`, `run`, `cancel`, `get`, ...); bare ids expand to `customers/{customer}/<collection>/{id}` |");
md.push("| `list` / `get` | GET endpoints (paymentsAccounts, invoices, operations, googleAdsFields.get) |");
md.push("");
md.push("`--customer <id>` (or `GOOGLE_ADS_CUSTOMER_ID`) supplies the `{customersId}` path");
md.push("placeholder; without either, the CLI uses the only account the credentials can");
md.push("access, and otherwise asks for the flag. Request bodies use proto JSON");
md.push("(camelCase; snake_case is accepted and normalised). Field names are validated");
md.push("locally against the discovery schema before any network call.");
md.push("");
md.push("## Curated commands");
md.push("");
md.push("| Command | Generic coverage it improves on |");
md.push("| --- | --- |");
md.push("| `search` | GAQL: raw `--query` or structured `--resource --fields --where --order-by --limit`; streams by default, flattened rows, summary row, paged mode |");
md.push("| `fields` | selectable / filterable / sortable fields per resource (attributes + compatible metrics and segments), live resource list, field details |");
md.push("| `customers` | `list` accessible accounts, `get` account details, `clients` under a manager |");
md.push("| `campaigns` | `list` with status / channel filters and optional metrics, `get` with budget; everything else falls through to the generic engine |");
md.push("| `assets` | `list`, `get`, `create` (TEXT, IMAGE, YOUTUBE_VIDEO, SITELINK, CALLOUT, STRUCTURED_SNIPPET + `--extra` for other types), `upload-video` (resumable upload with `--wait`) |");
md.push("| `labels` | `list`, `create`, `update`, `remove`, `attach`, `detach` (campaign / customer / ad group / ad group criterion associations) |");
md.push("| `negative-keywords` | `list`, `add`, `remove` across CAMPAIGN, AD_GROUP, SHARED_SET with conflict, blast-radius, and single-word-BROAD guardrails |");
md.push("| `shared-sets` | `list`, `create`, `rename`, `remove`, `attach`, `detach`, `attach-account`, `detach-account` for negative shared sets |");
md.push("| `operations` | `get`, `wait`, `cancel`, `list` for long-running operations |");
md.push("| `resources` | the catalog, grouped |");
md.push("| `reference` | metrics and segments reference (parsed from Google's docs), release notes |");
md.push("| `discovery` | the live discovery document, summarised |");
md.push("| `api` | raw REST escape hatch: `api get\\|post\\|patch\\|delete <path>` |");
md.push("");
md.push("## Resources");
md.push("");
let currentGroup = null;
for (const res of resources) {
  const groupName = GROUPS.find(([id]) => id === res.group)?.[1] ?? "Other";
  if (groupName !== currentGroup) {
    md.push(`### ${groupName}`);
    md.push("");
    md.push("| Resource | Verbs |");
    md.push("| --- | --- |");
    currentGroup = groupName;
  }
  const verbs = res.methods.map((m) => `${m.m}${m.write ? " 🔒" : ""}${m.validate ? " ✓dry-run" : ""}${m.paged ? " *paged" : ""}${m.media ? " ⬆media" : ""}`).join(", ");
  md.push(`| \`${res.r}\` - ${res.label} | ${verbs} |`);
}
md.push("");
md.push("🔒 requires `--confirm` · ✓dry-run accepts `--dry-run` (validateOnly) · *paged · ⬆media upload");
md.push("");
md.push("## Method reference");
md.push("");
md.push("| Resource | Verb | HTTP | Path | Request fields | Gating | Description |");
md.push("| --- | --- | --- | --- | --- | --- | --- |");
for (const res of resources) {
  for (const m of res.methods) {
    const fields = m.f.length > 0 ? m.f.map((f) => `\`${f.n}\`:${f.t.replace(/\|/g, "\\|")}`).join(" ") : "-";
    const gating = m.write ? (m.validate ? "--confirm / --dry-run" : "--confirm") : "none";
    const desc = (m.d ?? "").replace(/\|/g, "\\|");
    md.push(`| \`${res.r}\` | \`${m.m}\` | ${m.h} | \`${m.p}\` | ${fields} | ${gating} | ${desc} |`);
  }
}
md.push("");

const tsPath = join(root, "src/api/catalog.ts");
const mdPath = join(root, "docs/API-COVERAGE.md");
if (check) {
  const drift = [];
  if (readFileSync(tsPath, "utf8") !== ts) drift.push(tsPath);
  if (readFileSync(mdPath, "utf8") !== md.join("\n")) drift.push(mdPath);
  if (drift.length > 0) {
    console.error(`catalog drift detected in:\n  ${drift.join("\n  ")}\nrun \`npm run catalog:generate\` and commit the result`);
    process.exit(1);
  }
  console.log(`catalog up to date (${resources.length} resources, ${methodCount} methods, ${snapshot.version} rev ${snapshot.revision})`);
} else {
  mkdirSync(dirname(tsPath), { recursive: true });
  mkdirSync(dirname(mdPath), { recursive: true });
  writeFileSync(tsPath, ts);
  writeFileSync(mdPath, md.join("\n"));
  console.log(`wrote src/api/catalog.ts and docs/API-COVERAGE.md (${resources.length} resources, ${methodCount} methods, ${snapshot.version} rev ${snapshot.revision})`);
}
