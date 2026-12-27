import { API_VERSION, GROUPS, METHOD_BY_ID, RESOURCES, RESOURCES_BY_KEY, type CatalogField, type CatalogMethod, type CatalogResource, type HttpVerb } from "../api/catalog.js";

/**
 * Catalog lookup helpers: resource aliases (kebab-case and friendlier names)
 * and verb resolution (camelCase, kebab-case, aliases, or the discovery id).
 */

export { API_VERSION, GROUPS, METHOD_BY_ID, RESOURCES, RESOURCES_BY_KEY };
export type { CatalogField, CatalogMethod, CatalogResource, HttpVerb };

/** Friendlier spellings agents reach for before the REST collection name. */
export const RESOURCE_ALIASES: Record<string, string> = {
  campaigns: "campaigns",
  "ad-groups": "adGroups",
  adgroups: "adGroups",
  "ad-group-ads": "adGroupAds",
  "ad-group-criteria": "adGroupCriteria",
  "ad-group-keywords": "adGroupCriteria",
  "campaign-budgets": "campaignBudgets",
  "campaign-criteria": "campaignCriteria",
  "campaign-negative-keywords": "campaignCriteria",
  "conversion-actions": "conversionActions",
  "conversion-tracking": "conversionActions",
  "batch-jobs": "batchJobs",
  "youtube-video-uploads": "youTubeVideoUploads",
  "youtube-uploads": "youTubeVideoUploads",
  "video-uploads": "youTubeVideoUploads",
  "youtube-videos": "youTubeVideoUploads",
  "planning": "planning",
  benchmarks: "planning",
  root: "planning",
  v26: "planning",
  "geo-targets": "geoTargetConstants",
  "geo-target-constants": "geoTargetConstants",
  "keyword-themes": "keywordThemeConstants",
  billing: "billingSetups",
  "account-budgets": "accountBudgetProposals",
  "account-links": "accountLinks",
  "negative-criteria": "customerNegativeCriteria",
  "customer-negative-criteria": "customerNegativeCriteria",
  "shared-sets": "sharedSets",
  "shared-criteria": "sharedCriteria",
  experiments: "experiments",
  recommendations: "recommendations",
  "user-lists": "userLists",
  "audience-insights": "audienceInsights",
  "asset-groups": "assetGroups",
  "asset-sets": "assetSets",
  "smart-campaign-settings": "smartCampaignSettings",
  "local-services-leads": "localServicesLeads",
  "customer-manager-links": "customerManagerLinks",
  "customer-client-links": "customerClientLinks",
  "data-links": "dataLinks",
  "product-links": "productLinks",
  "offline-user-data-jobs": "offlineUserDataJobs",
  "offline-conversion-jobs": "offlineUserDataJobs",
  "google-ads-fields": "googleAdsFields",
  "long-running-operations": "operations",
};

/** GAQL resource for a REST collection, when the names differ or agents need the hint. */
export const GAQL_RESOURCE_OF: Record<string, string> = {
  campaigns: "campaign",
  campaignBudgets: "campaign_budget",
  campaignCriteria: "campaign_criterion",
  campaignLabels: "campaign_label",
  campaignAssets: "campaign_asset",
  campaignAssetSets: "campaign_asset_set",
  campaignSharedSets: "campaign_shared_set",
  campaignDrafts: "campaign_draft",
  campaignBidModifiers: "campaign_bid_modifier",
  campaignConversionGoals: "campaign_conversion_goal",
  adGroups: "ad_group",
  adGroupAds: "ad_group_ad",
  adGroupAdLabels: "ad_group_ad_label",
  adGroupAssets: "ad_group_asset",
  adGroupAssetSets: "ad_group_asset_set",
  adGroupBidModifiers: "ad_group_bid_modifier",
  adGroupCriteria: "ad_group_criterion",
  adGroupCriterionLabels: "ad_group_criterion_label",
  adGroupLabels: "ad_group_label",
  adParameters: "ad_parameter",
  ads: "ad",
  assets: "asset",
  assetSets: "asset_set",
  assetSetAssets: "asset_set_asset",
  assetGroups: "asset_group",
  assetGroupAssets: "asset_group_asset",
  assetGroupSignals: "asset_group_signal",
  assetGroupListingGroupFilters: "asset_group_listing_group_filter",
  labels: "label",
  sharedSets: "shared_set",
  sharedCriteria: "shared_criterion",
  customerNegativeCriteria: "customer_negative_criterion",
  customerLabels: "customer_label",
  customerAssets: "customer_asset",
  customerAssetSets: "customer_asset_set",
  customerClientLinks: "customer_client_link",
  customerManagerLinks: "customer_manager_link",
  customerConversionGoals: "customer_conversion_goal",
  customerUserAccesses: "customer_user_access",
  customerUserAccessInvitations: "customer_user_access_invitation",
  accountBudgetProposals: "account_budget_proposal",
  accountLinks: "account_link",
  billingSetups: "billing_setup",
  biddingStrategies: "bidding_strategy",
  biddingDataExclusions: "bidding_data_exclusion",
  biddingSeasonalityAdjustments: "bidding_seasonality_adjustment",
  conversionActions: "conversion_action",
  conversionCustomVariables: "conversion_custom_variable",
  conversionValueRules: "conversion_value_rule",
  conversionValueRuleSets: "conversion_value_rule_set",
  customConversionGoals: "custom_conversion_goal",
  audiences: "audience",
  userLists: "user_list",
  customAudiences: "custom_audience",
  customInterests: "custom_interest",
  remarketingActions: "remarketing_action",
  experiments: "experiment",
  experimentArms: "experiment_arm",
  recommendations: "recommendation",
  recommendationSubscriptions: "recommendation_subscription",
  batchJobs: "batch_job",
  offlineUserDataJobs: "offline_user_data_job",
  keywordPlans: "keyword_plan",
  keywordPlanAdGroups: "keyword_plan_ad_group",
  keywordPlanAdGroupKeywords: "keyword_plan_ad_group_keyword",
  keywordPlanCampaigns: "keyword_plan_campaign",
  keywordPlanCampaignKeywords: "keyword_plan_campaign_keyword",
  youTubeVideoUploads: "you_tube_video_upload",
  smartCampaignSettings: "smart_campaign_setting",
  localServicesLeads: "local_services_lead",
  customizerAttributes: "customizer_attribute",
  campaignCustomizers: "campaign_customizer",
  adGroupCustomizers: "ad_group_customizer",
  CustomerCustomizers: "customer_customizer",
  AdGroupCriterionCustomizers: "ad_group_criterion_customizer",
};

export function normalizeKey(value: string): string {
  return value.replace(/[-_.]/g, "").toLowerCase();
}

export function snakeToCamel(value: string): string {
  return value.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
}

const ALIAS_INDEX: ReadonlyMap<string, string> = new Map(Object.entries(RESOURCE_ALIASES).map(([alias, key]) => [normalizeKey(alias), key]));
const RESOURCE_INDEX: ReadonlyMap<string, CatalogResource> = new Map(RESOURCES.map((res) => [normalizeKey(res.r), res]));
const METHOD_INDEX: ReadonlyMap<string, ReadonlyMap<string, CatalogMethod>> = new Map(
  RESOURCES.map((res) => {
    const verbs = new Map<string, CatalogMethod>();
    for (const method of res.methods) {
      verbs.set(normalizeKey(method.m), method);
      for (const alias of method.a ?? []) verbs.set(normalizeKey(alias), method);
      verbs.set(normalizeKey(method.id.split(".").pop() ?? method.m), method);
    }
    return [res.r, verbs];
  }),
);

export function resolveResource(name: string | undefined): CatalogResource | undefined {
  if (name === undefined || name.length === 0) return undefined;
  const key = normalizeKey(name);
  return RESOURCE_INDEX.get(key) ?? (ALIAS_INDEX.has(key) ? RESOURCES_BY_KEY.get(ALIAS_INDEX.get(key) ?? "") : undefined);
}

export function resolveVerb(resource: CatalogResource, verb: string | undefined): CatalogMethod | undefined {
  if (verb === undefined || verb.length === 0) return undefined;
  return METHOD_INDEX.get(resource.r)?.get(normalizeKey(verb));
}

/** Mutations need --confirm; read-like computations over POST do not. */
export function isWriteMethod(method: CatalogMethod): boolean {
  return method.write;
}

/** Request fields settable through --set / --body (path-bound fields excluded already). */
export function settableFields(method: CatalogMethod): CatalogField[] {
  return method.f;
}

export function verbSuggestions(resource: CatalogResource): string {
  return resource.methods.map((m) => m.m).join(", ");
}

/** Collection segment of a method's path template, e.g. campaigns for customers/{id}/campaigns:mutate. */
export function collectionOf(method: CatalogMethod): string | undefined {
  const segments = method.p.replace(/:[^/]+$/, "").split("/");
  return segments[segments.length - 1] || undefined;
}

export function methodById(id: string): { resource: CatalogResource; method: CatalogMethod } | undefined {
  return METHOD_BY_ID.get(id);
}

/** Path template placeholders in order, e.g. ["customersId", "adGroupAdsId"]. */
export function placeholdersOf(method: CatalogMethod): string[] {
  return [...method.p.matchAll(/\{([^}]+)\}/g)].map((m) => m[1] ?? "");
}

/** The collection named in the template segment right before a placeholder. */
export function templateCollectionBefore(method: CatalogMethod, placeholder: string): string | undefined {
  const parts = method.p.replace(/:[^/]+$/, "").split("/");
  const index = parts.findIndex((part) => part === `{${placeholder}}`);
  return index > 0 ? parts[index - 1] : undefined;
}
