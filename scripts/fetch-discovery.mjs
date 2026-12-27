#!/usr/bin/env node
/**
 * Downloads the Google Ads API discovery document and writes a trimmed snapshot
 * to scripts/discovery/<version>.json - the committed input for
 * scripts/generate-catalog.mjs, so the catalog check runs offline in CI.
 *
 *   node scripts/fetch-discovery.mjs              # latest version (v26)
 *   node scripts/fetch-discovery.mjs v25          # another version
 *   node scripts/fetch-discovery.mjs v25 --stdout # print instead of write
 *
 * The snapshot keeps only what the catalog needs: resources, methods, path
 * parameters, media-upload metadata, and the request schemas' top-level fields.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const version = args.find((a) => /^v\d+$/.test(a)) ?? "v26";
const stdout = args.includes("--stdout");
const url = `https://googleads.googleapis.com/$discovery/rest?version=${version}`;

const firstSentence = (text) => {
  const flat = String(text ?? "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentence = flat.split(/(?<=\.)\s/)[0] ?? "";
  return (sentence.length > 220 ? `${sentence.slice(0, 217)}...` : sentence) || undefined;
};

const shortRef = (ref) => (typeof ref === "string" ? ref.split("__").pop() : undefined);

function fieldType(prop) {
  if (prop.$ref) return shortRef(prop.$ref);
  if (prop.type === "array") {
    const item = prop.items ?? {};
    return `array<${item.$ref ? shortRef(item.$ref) : (item.type ?? "any")}>`;
  }
  return prop.type ?? "any";
}

function fieldEntry(name, prop) {
  const entry = { n: name, t: fieldType(prop) };
  const description = firstSentence(prop.description);
  if (description) entry.d = description;
  if (Array.isArray(prop.enum) && prop.enum.length > 0) entry.e = prop.enum;
  return entry;
}

const response = await fetch(url, { headers: { "user-agent": "google-ads-axi catalog fetch" } });
if (!response.ok) {
  console.error(`discovery fetch failed: HTTP ${response.status} for ${url}`);
  process.exit(1);
}
const doc = await response.json();
const schemas = doc.schemas ?? {};

/** Media upload resources are merged into the collection they upload into. */
const MEDIA_HOME = { upload: { key: "youTubeVideoUploads", name: "create", aliases: ["upload"] } };
const TOP_LEVEL_KEYS = { v26: "planning" };
const GROUPS = {
  account: new Set([
    "customers", "customerClientLinks", "customerManagerLinks", "customerLabels", "customerAssets", "customerAssetSets",
    "customerCustomizers", "customerNegativeCriteria", "customerConversionGoals", "customerUserAccesses",
    "customerUserAccessInvitations", "accountBudgetProposals", "accountLinks", "billingSetups", "paymentsAccounts",
    "invoices", "productLinks", "productLinkInvitations", "dataLinks", "customConversionGoals",
    "conversionGoalCampaignConfigs", "CampaignGoalConfigs", "customerBudgetNetworkSettings",
    "customerSkAdNetworkConversionValueSchemas", "userListCustomerTypes", "multiPartyAuthReview", "incentives",
    "CustomerCustomizers",
  ]),
  campaigns: new Set([
    "campaigns", "campaignBudgets", "campaignCriteria", "campaignLabels", "campaignAssets", "campaignAssetSets",
    "campaignBidModifiers", "campaignConversionGoals", "campaignCustomizers", "campaignGroups", "campaignSharedSets",
    "biddingStrategies", "biddingDataExclusions", "biddingSeasonalityAdjustments", "campaignDrafts", "experiments",
    "experimentArms", "sharedSets", "sharedCriteria", "Goals",
  ]),
  "ad-groups": new Set([
    "adGroups", "adGroupAds", "adGroupAdLabels", "adGroupAssets", "adGroupAssetSets", "adGroupBidModifiers",
    "adGroupCriteria", "adGroupCriterionLabels", "AdGroupCriterionCustomizers", "adGroupCustomizers", "adGroupLabels",
    "adParameters",
  ]),
  assets: new Set([
    "assets", "assetSets", "assetSetAssets", "assetGroups", "assetGroupAssets", "assetGroupSignals",
    "assetGroupListingGroupFilters", "assetGenerations", "youTubeVideoUploads",
  ]),
  audiences: new Set(["audiences", "userLists", "customAudiences", "customInterests", "remarketingActions"]),
  conversions: new Set([
    "conversionActions", "conversionCustomVariables", "conversionValueRuleSets", "conversionValueRules",
    "offlineUserDataJobs",
  ]),
  automation: new Set(["batchJobs", "operations", "recommendations", "recommendationSubscriptions"]),
  "local-services": new Set(["localServices", "localServicesLeads"]),
  reporting: new Set(["googleAds"]),
  planning: new Set(["planning", "keywordPlanAdGroups", "keywordPlanAdGroupKeywords", "keywordPlanCampaigns", "keywordPlanCampaignKeywords", "keywordPlans"]),
  reference: new Set(["googleAdsFields", "geoTargetConstants", "keywordThemeConstants", "audienceInsights"]),
};

const resources = new Map();

function resourceEntry(key, path) {
  let entry = resources.get(key);
  if (entry === undefined) {
    entry = { key, path, group: Object.entries(GROUPS).find(([, set]) => set.has(key))?.[0] ?? "other", methods: [] };
    resources.set(key, entry);
  }
  return entry;
}

function methodEntry(name, method) {
  const requestRef = method.request?.$ref;
  const request = shortRef(requestRef);
  const responseRef = shortRef(method.response?.$ref);
  // Path params come from `parameters` (location: path), NOT parameterOrder:
  // the discovery document omits some (adGroupAd, campaignDraft) from the order list.
  // customerId always comes first in the flatPath; every other path param is the single item id.
  // Some item-bound verbs (campaignDrafts.listAsyncErrors) don't list customerId at all because
  // the resource-name pattern already embeds it - add it back so the placeholder can be filled.
  // Collection-valued params (operations.list `name` = customers/x/operations) have no
  // flatPath placeholder and are dropped here.
  const flatPath = String(method.flatPath ?? "");
  const pathEntries = Object.entries(method.parameters ?? {}).filter(
    ([, p]) => p.location === "path" && (p.pattern === "^[^/]+$" || /\[\^\/\]\+\$$/.test(p.pattern ?? "")),
  );
  if (flatPath.includes("{customersId}") && !pathEntries.some(([n]) => n === "customerId")) pathEntries.unshift(["customerId", { pattern: "^[^/]+$" }]);
  const params = pathEntries
    .map(([n, p]) => ({ n, pattern: p.pattern ?? undefined, order: n === "customerId" ? 0 : 1 }))
    .sort((a, b) => a.order - b.order)
    .map(({ n, pattern }) => ({ n, pattern }));
  const query = Object.entries(method.parameters ?? {})
    .filter(([, p]) => p.location === "query")
    .map(([n]) => n);
  const paramNames = new Set(params.map((p) => p.n));
  const schema = requestRef ? schemas[requestRef] : undefined;
  const fields = [];
  for (const [name, prop] of Object.entries(schema?.properties ?? {})) {
    if (paramNames.has(name)) continue;
    fields.push(fieldEntry(name, prop));
  }
  const entry = {
    id: method.id,
    name,
    httpMethod: method.httpMethod,
    flatPath: flatPath.replace(/^v\d+[:/]/, ""),
    path: String(method.path ?? "").replace(/^v\d+[:/]/, ""),
    description: firstSentence(method.description),
    request,
    response: responseRef,
    params,
    query: query.length > 0 ? query : undefined,
    fields,
    paged: fields.some((f) => f.n === "pageToken"),
  };
  if (method.supportsMediaUpload) {
    const media = method.mediaUpload ?? {};
    entry.media = {
      accept: media.accept ?? [],
      resumable: media.protocols?.resumable?.path,
      simple: media.protocols?.simple?.path,
      maxBytes: Number(media.maxSize ?? 0) || undefined,
    };
  }
  return entry;
}

function walk(prefix, node) {
  for (const [name, resource] of Object.entries(node ?? {})) {
    const path = prefix ? `${prefix}.${name}` : name;
    for (const [methodName, method] of Object.entries(resource.methods ?? {})) {
      const media = MEDIA_HOME[path === "media" ? methodName : ""];
      if (path === "media" && media === undefined) continue;
      const key = path === "media" ? media.key : (path.includes(".") ? path.split(".").pop() : (TOP_LEVEL_KEYS[name] ?? name));
      const methodPath = path === "media" ? `${media.key}.create` : `${path}.${methodName}`;
      const entry = methodEntry(path === "media" ? media.name : methodName, method);
      if (path === "media") entry.aliases = media.aliases;
      entry.resourcePath = methodPath;
      resourceEntry(key, path === "media" ? "customers.youTubeVideoUploads" : path).methods.push(entry);
    }
    if (resource.resources) walk(path, resource.resources);
  }
}
walk("", doc.resources);

const list = [...resources.values()].sort((a, b) => a.key.localeCompare(b.key));
for (const entry of list) entry.methods.sort((a, b) => a.name.localeCompare(b.name));

const snapshot = {
  version: doc.version,
  revision: doc.revision,
  title: doc.title,
  rootUrl: doc.rootUrl,
  discoveryUrl: url,
  fetchedAt: new Date().toISOString().slice(0, 10),
  methodCount: list.reduce((n, r) => n + r.methods.length, 0),
  resources: list,
};

const json = `${JSON.stringify(snapshot, null, 1)}\n`;
if (stdout) {
  process.stdout.write(json);
} else {
  const out = join(root, "scripts", "discovery", `${doc.version}.json`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, json);
  console.log(
    `wrote scripts/discovery/${doc.version}.json (${list.length} resources, ${snapshot.methodCount} methods, revision ${doc.revision}, ${(json.length / 1024).toFixed(0)} KB)`,
  );
}
