import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { API_VERSION, GROUPS, METHOD_BY_ID, READ_LIKE_POST_VERBS, RESOURCES, RESOURCES_BY_KEY, type CatalogMethod, type CatalogResource } from "../src/api/catalog.js";
import { resolveResource, resolveVerb, placeholdersOf, templateCollectionBefore, GAQL_RESOURCE_OF, isWriteMethod, collectionOf } from "../src/engine/catalog.js";
import { buildRequest, resolveFieldName } from "../src/engine/request.js";
import { verbUsage, resourceHelp, GENERIC_FLAGS, parseSets } from "../src/engine/dispatch.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("generated catalog", () => {
  it("is internally consistent and complete", () => {
    expect(API_VERSION).toBe("v26");
    expect(RESOURCES.length).toBeGreaterThan(90);
    const keys = RESOURCES.map((r) => r.r);
    expect(new Set(keys).size).toBe(keys.length);
    for (const res of RESOURCES) {
      expect(RESOURCES_BY_KEY.get(res.r)).toBe(res);
      expect(res.methods.length).toBeGreaterThan(0);
      expect(GROUPS.some(([id]) => id === res.group)).toBe(true);
      for (const method of res.methods) {
        expect(METHOD_BY_ID.get(method.id)?.method, method.id).toBe(method);
        expect(method.p.length).toBeGreaterThan(0);
        expect(placeholdersOf(method).length, `${method.id} placeholders vs params`).toBe(method.params.length);
        if (method.media) expect(method.media.resumable).toContain("youTubeVideoUploads:create");
      }
    }
    const total = RESOURCES.reduce((n, r) => n + r.methods.length, 0);
    expect(total).toBe(177);
  });

  it("classifies gating: POST compute verbs need no --confirm, mutations do", () => {
    const verb = (r: string, m: string): CatalogMethod => {
      const method = resolveVerb(RESOURCES_BY_KEY.get(r) as CatalogResource, m);
      if (method === undefined) throw new Error(`missing ${r}.${m}`);
      return method;
    };
    for (const [r, m] of [["googleAds", "search"], ["googleAds", "searchStream"], ["customers", "listAccessibleCustomers"], ["customers", "generateKeywordIdeas"], ["customers", "suggestKeywordThemes"], ["planning", "listPlannableLocations"], ["operations", "wait"], ["reservations", "quoteCampaigns"], ["customers", "checkLocalServicesEligibility"]]) {
      expect(isWriteMethod(verb(r as string, m as string)), `${r}.${m}`).toBe(false);
    }
    for (const [r, m] of [["googleAds", "mutate"], ["campaigns", "mutate"], ["campaigns", "enablePMaxBrandGuidelines"], ["recommendations", "generate"], ["smartCampaignSettings", "generatePMaxDraftCampaign"], ["reservations", "bookCampaigns"], ["operations", "cancel"], ["youTubeVideoUploads", "create"], ["multiPartyAuthReview", "resolve"], ["customers", "uploadClickConversions"]]) {
      expect(isWriteMethod(verb(r as string, m as string)), `${r}.${m}`).toBe(true);
    }
    expect(READ_LIKE_POST_VERBS).not.toContain("generate");
    expect(verb("campaigns", "mutate").validate).toBe(true);
    expect(verb("campaigns", "enablePMaxBrandGuidelines").validate).toBeUndefined();
  });

  it("resolves resources by exact, normalized, and alias spellings", () => {
    expect(resolveResource("campaigns")?.r).toBe("campaigns");
    expect(resolveResource("CampaignGoalConfigs")?.r).toBe("CampaignGoalConfigs");
    expect(resolveResource("campaign-goal-configs")?.r).toBe("CampaignGoalConfigs");
    expect(resolveResource("ad-groups")?.r).toBe("adGroups");
    expect(resolveResource("AD_GROUPS")?.r).toBe("adGroups");
    expect(resolveResource("youtube-uploads")?.r).toBe("youTubeVideoUploads");
    expect(resolveResource("v26")?.r).toBe("planning");
    expect(resolveResource("geo-targets")?.r).toBe("geoTargetConstants");
    expect(resolveResource("nope")).toBeUndefined();
  });

  it("resolves verbs by name, alias, kebab-case, and discovery id tail", () => {
    const budgets = RESOURCES_BY_KEY.get("campaignBudgets") as CatalogResource;
    expect(resolveVerb(budgets, "mutate")?.m).toBe("mutate");
    const uploads = RESOURCES_BY_KEY.get("youTubeVideoUploads") as CatalogResource;
    expect(resolveVerb(uploads, "create")?.m).toBe("create");
    expect(resolveVerb(uploads, "upload")).toBe(resolveVerb(uploads, "create"));
    const campaigns = RESOURCES_BY_KEY.get("campaigns") as CatalogResource;
    expect(resolveVerb(campaigns, "enable-pmax-brand-guidelines")?.m).toBe("enablePMaxBrandGuidelines");
    expect(resolveVerb(campaigns, "nope")).toBeUndefined();
    expect(collectionOf(verbOf(campaigns, "mutate"))).toBe("campaigns");
    expect(templateCollectionBefore(verbOf(RESOURCES_BY_KEY.get("adGroupAds") as CatalogResource, "removeAutomaticallyCreatedAssets"), "adGroupAdsId")).toBe("adGroupAds");
  });

  it("maps collections to GAQL resources for read-back hints", () => {
    expect(GAQL_RESOURCE_OF["adGroupCriteria"]).toBe("ad_group_criterion");
    expect(GAQL_RESOURCE_OF["campaigns"]).toBe("campaign");
    for (const key of Object.keys(GAQL_RESOURCE_OF)) expect(RESOURCES_BY_KEY.has(key), key).toBe(true);
  });

  it("docs and catalog agree", () => {
    const md = readFileSync(join(root, "docs/API-COVERAGE.md"), "utf8");
    expect(md).toContain(`**${RESOURCES.length} resources**`);
    for (const res of RESOURCES) expect(md).toContain(`\`${res.r}\``);
  });
});

function verbOf(resource: CatalogResource, name: string): CatalogMethod {
  const method = resource.methods.find((m) => m.m === name);
  if (method === undefined) throw new Error(`no ${name}`);
  return method;
}

describe("engine/request buildRequest", () => {
  const campaigns = RESOURCES_BY_KEY.get("campaigns") as CatalogResource;
  const mutate = verbOf(campaigns, "mutate");

  it("substitutes the customer id and validates request fields (snake_case accepted)", () => {
    const built = buildRequest(mutate, { customer: "123", ids: [], sets: {}, operations: [{ create: { name: "A" } }], dryRun: true }, "c");
    expect(built.path).toBe("customers/123/campaigns:mutate");
    expect(built.body).toEqual({ operations: [{ create: { name: "A" } }], validateOnly: true });
    const snake = buildRequest(mutate, { customer: "123", ids: [], sets: { partial_failure: true }, body: { response_content_type: "MUTABLE_RESOURCE" }, dryRun: false }, "c");
    expect(snake.body).toEqual({ responseContentType: "MUTABLE_RESOURCE", partialFailure: true });
    expect(resolveFieldName(mutate, "validate_only")).toBe("validateOnly");
  });

  it("rejects unknown fields, missing customers, and misplaced flags with the settable list", () => {
    expect(() => buildRequest(mutate, { customer: "1", ids: [], sets: {}, body: { operation: [] }, dryRun: false }, "c")).toThrow(/"operation" is not a field of MutateCampaignsRequest/);
    expect(() => buildRequest(mutate, { customer: "1", ids: [], sets: {}, body: {}, dryRun: false }, "c")).not.toThrow();
    expect(() => buildRequest(mutate, { ids: [], sets: {}, dryRun: false }, "c")).toThrow(/--customer <id> is required/);
    expect(() => buildRequest(mutate, { customer: "1", ids: [], sets: {}, dryRun: false, operations: [1] }, "c")).not.toThrow();
    const readVerb = verbOf(RESOURCES_BY_KEY.get("customers") as CatalogResource, "listAccessibleCustomers");
    expect(() => buildRequest(readVerb, { ids: [], sets: {}, body: { x: 1 }, dryRun: false }, "c")).toThrow(/is not a field/);
    expect(() => buildRequest(readVerb, { ids: [], sets: {}, body: { customerId: "1" }, dryRun: false }, "c")).not.toThrow();
    expect(() => buildRequest(readVerb, { ids: [], sets: {}, dryRun: true }, "c")).toThrow(/--dry-run needs a request with validateOnly/);
  });

  it("expands bare item ids into resource names for item-bound verbs and validates them", () => {
    const adGroupAds = RESOURCES_BY_KEY.get("adGroupAds") as CatalogResource;
    const remove = verbOf(adGroupAds, "removeAutomaticallyCreatedAssets");
    const built = buildRequest(remove, { customer: "123", ids: ["456"], sets: {}, dryRun: false }, "c");
    expect(built.path).toBe("customers/123/adGroupAds/456:removeAutomaticallyCreatedAssets");
    const named = buildRequest(remove, { customer: "123", ids: ["customers/123/adGroupAds/999"], sets: {}, dryRun: false }, "c");
    expect(named.path).toBe("customers/123/adGroupAds/999:removeAutomaticallyCreatedAssets");
    expect(() => buildRequest(remove, { customer: "123", ids: [], sets: {}, dryRun: false }, "c")).toThrow(/missing <id> for adGroupAd/);
    const incentives = RESOURCES_BY_KEY.get("incentives") as CatalogResource;
    const apply = verbOf(incentives, "applyIncentive");
    expect(buildRequest(apply, { customer: "123", ids: ["777"], sets: {}, dryRun: false }, "c").path).toBe("customers/123/incentives/777:applyIncentive");
    expect(() => buildRequest(apply, { customer: "123", ids: ["abc"], sets: {}, dryRun: false }, "c")).toThrow(/numeric id/);
    const planning = RESOURCES_BY_KEY.get("planning") as CatalogResource;
    expect(buildRequest(verbOf(planning, "listPlannableLocations"), { ids: [], sets: {}, dryRun: false }, "c").path).toBe("listPlannableLocations");
    // customerId is implied by the resource-name pattern; paging travels in the query string on GET verbs.
    const drafts = RESOURCES_BY_KEY.get("campaignDrafts") as CatalogResource;
    const listErrors = verbOf(drafts, "listAsyncErrors");
    expect(buildRequest(listErrors, { customer: "123", ids: ["customers/123/campaignDrafts/42"], sets: {}, dryRun: false, pageToken: "t", pageSize: 50 }, "c").path).toBe(
      "customers/123/campaignDrafts/42:listAsyncErrors?pageToken=t&pageSize=50",
    );
    expect(() => buildRequest(listErrors, { customer: "123", ids: [], sets: {}, dryRun: false }, "c")).toThrow(/missing <id>/);
    const operations = RESOURCES_BY_KEY.get("operations") as CatalogResource;
    expect(buildRequest(verbOf(operations, "list"), { customer: "123", ids: [], sets: {}, dryRun: false }, "c").path).toBe("customers/123/operations");
    expect(buildRequest(verbOf(operations, "get"), { customer: "123", ids: ["customers/123/operations/abc"], sets: {}, dryRun: false }, "c").path).toBe("customers/123/operations/abc");
    const fieldsGet = verbOf(RESOURCES_BY_KEY.get("googleAdsFields") as CatalogResource, "get");
    expect(buildRequest(fieldsGet, { ids: ["metrics.clicks"], sets: {}, dryRun: false }, "c").path).toBe("googleAdsFields/metrics.clicks");
  });

  it("routes paging fields only on paged verbs", () => {
    const search = verbOf(RESOURCES_BY_KEY.get("googleAds") as CatalogResource, "search");
    expect(buildRequest(search, { customer: "1", ids: [], sets: {}, body: { query: "SELECT a FROM b" }, dryRun: false, pageToken: "t", pageSize: 100 }, "c").body).toEqual({ query: "SELECT a FROM b", pageToken: "t", pageSize: 100 });
  });

  it("parseSets accepts JSON values and rejects malformed pairs", () => {
    expect(parseSets({ set: ["partialFailure=true", "responseContentType=MUTABLE_RESOURCE", "x=[1,2]"] })).toEqual({ partialFailure: true, responseContentType: "MUTABLE_RESOURCE", x: [1, 2] });
    expect(() => parseSets({ set: ["nope"] })).toThrow(/key=value/);
  });

  it("resource help lists verbs, request shapes, flags, and examples; generic flags cover every switch", () => {
    const help = resourceHelp(campaigns);
    expect(help).toContain("google-ads-axi campaigns - Campaigns (customers/{customer}/campaigns)");
    expect(help).toContain("mutate --operations <json> | --body <json> (--dry-run | --confirm)");
    expect(help).toContain("validateOnly: boolean");
    expect(help).toContain("--dry-run");
    expect(help).toContain("examples:");
    expect(verbUsage(verbOf(campaigns, "enablePMaxBrandGuidelines"))).toBe("enablePMaxBrandGuidelines --operations <json> | --body <json> --confirm");
    for (const flag of ["customer", "id", "body", "set", "operations", "dry-run", "page-token", "page-size", "confirm", "json", "full", "timeout", "login-customer-id", "linked-customer-id"]) {
      expect(GENERIC_FLAGS[flag], flag).toBeDefined();
    }
  });
});
