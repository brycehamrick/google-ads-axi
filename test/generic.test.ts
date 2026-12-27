import { describe, expect, it } from "vitest";
import { AxiError } from "axi-sdk-js";
import { resourceCommand, executeMethod } from "../src/engine/dispatch.js";
import { resolveResource } from "../src/engine/catalog.js";
import { homeCommand } from "../src/commands/home.js";
import { resourcesCommand } from "../src/commands/resources.js";
import { apiCommand } from "../src/commands/api.js";
import { referenceCommand } from "../src/commands/reference.js";
import { discoveryCommand } from "../src/commands/discovery.js";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contextFor, helpOf, mutateCalls, out, queries, rows, unauthenticatedContext } from "./helpers.js";

const handler = (resource: string) => resourceCommand(resolveResource(resource) as NonNullable<ReturnType<typeof resolveResource>>);

describe("generic engine", () => {
  const handler = (resource: string) => resourceCommand(resolveResource(resource) as NonNullable<ReturnType<typeof resolveResource>>);

  it("gates mutations behind --confirm (before any network), offers --dry-run, and refuses under read-only", async () => {
    const { ctx, calls } = contextFor();
    const campaigns = handler("campaigns");
    await expect(campaigns(["mutate", "--operations", "[{}]"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("--confirm") });
    expect(calls).toHaveLength(0);
    const dry = out(await campaigns(["mutate", "--operations", '[{"create":{"name":"N"}}]', "--dry-run"], ctx));
    expect(mutateCalls(calls)[0]?.body).toEqual({ operations: [{ create: { name: "N" } }], validateOnly: true });
    expect(dry["dry_run"]).toContain("nothing committed");
    expect(helpOf(dry)).toContain("--confirm");
    const ro = contextFor(undefined, { readOnly: true });
    await expect(campaigns(["mutate", "--operations", "[{}]", "--confirm"], ro.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("GOOGLE_ADS_READ_ONLY") });
    await campaigns(["mutate", "--operations", "[{}]", "--dry-run"], ro.ctx); // dry run is not a write
    expect(mutateCalls(ro.calls)).toHaveLength(1);
  });

  it("read-like POST verbs need no --confirm; write verbs do; unknown verbs and flags fail loud", async () => {
    const { ctx, calls } = contextFor((call) => (call.path === "customers/1234567890:generateKeywordIdeas" ? { body: { results: [] } } : undefined));
    const ideas = out(await handler("customers")(["generateKeywordIdeas", "--body", JSON.stringify({ keywordSeed: { keywords: ["shoes"] }, geoTargetConstants: ["geoTargetConstants/2840"] })], ctx));
    expect(calls[0]).toMatchObject({ method: "POST", path: "customers/1234567890:generateKeywordIdeas" });
    expect(ideas["results"]).toEqual([]);
    await expect(handler("customers")(["createCustomerClient", "--body", "{}"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(handler("customers")(["frobnicate"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("unknown verb") });
    await expect(handler("campaigns")(["mutate", "--nope"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", suggestions: expect.arrayContaining([expect.stringContaining("Valid flags")]) });
    await expect(handler("campaigns")(["mutate", "--body", '{"operation":[]}'], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("is not a field of MutateCampaignsRequest") });
    await expect(handler("customers")(["listAccessibleCustomers", "extra"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(handler("customers")(["listAccessibleCustomers", "--page-token", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await handler("campaigns")([], ctx))).toContain("google-ads-axi campaigns -");
  });

  it("sends GET verbs without a body, expands item ids, applies --set, and reads @files", async () => {
    const { ctx, calls } = contextFor();
    await handler("customers")(["listAccessibleCustomers"], ctx);
    expect(calls[0]).toMatchObject({ method: "GET", path: "customers:listAccessibleCustomers", body: undefined });
    await handler("campaignDrafts")(["promote", "42", "--confirm"], ctx);
    expect(calls[1]).toMatchObject({ method: "POST", path: "customers/1234567890/campaignDrafts/42:promote", body: {} });
    await handler("operations")(["cancel", "--id", "customers/1234567890/operations/op1", "--confirm"], ctx);
    expect(calls[2]).toMatchObject({ method: "POST", path: "customers/1234567890/operations/op1:cancel" });
    await handler("campaigns")(["mutate", "--body", '{"operations":[],"responseContentType":"MUTABLE_RESOURCE"}', "--set", "partialFailure=true", "--dry-run"], ctx);
    expect(calls[3]?.body).toEqual({ operations: [], responseContentType: "MUTABLE_RESOURCE", partialFailure: true, validateOnly: true });
    const opsFile = join(tmpdir(), `gads-ops-${process.pid}.json`);
    writeFileSync(opsFile, JSON.stringify([{ create: { name: "From file" } }]));
    try {
      await handler("campaigns")(["mutate", "--operations", `@${opsFile}`, "--dry-run"], ctx);
      expect(calls[4]?.body).toEqual({ operations: [{ create: { name: "From file" } }], validateOnly: true });
    } finally {
      rmSync(opsFile, { force: true });
    }
    await expect(handler("campaigns")(["mutate", "--set", "bogus=1", "--dry-run"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await handler("planning")(["listPlannableLocations", "--body", "{}"], ctx);
    expect(calls[5]).toMatchObject({ method: "POST", path: "listPlannableLocations", body: undefined });
    await expect(handler("campaigns")(["mutate", "--operations", "{}", "--dry-run"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(handler("campaigns")(["mutate", "--operations", "not json", "--dry-run"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await handler("campaignDrafts")(["listAsyncErrors", "9", "--page-size", "50", "--page-token", "t"], ctx);
    expect(calls.at(-1)).toMatchObject({ method: "GET", path: "customers/1234567890/campaignDrafts/9:listAsyncErrors?pageToken=t&pageSize=50" });
  });

  it("shows per-verb help: usage, every request field, gating flags, and the reference link", async () => {
    const { ctx, calls } = contextFor();
    const help = String(await handler("campaigns")(["mutate", "--help"], ctx));
    expect(help).toContain("google-ads-axi campaigns mutate -");
    expect(help).toContain("usage: google-ads-axi campaigns mutate --operations <json> | --body <json> (--dry-run | --confirm)");
    expect(help).toContain("POST customers/{customersId}/campaigns:mutate  (MutateCampaignsRequest)");
    expect(help).toMatch(/operations\s+array<CampaignOperation>/);
    expect(help).toContain("--dry-run");
    expect(help).toContain("--confirm");
    expect(help).toContain("reference: https://developers.google.com/google-ads/api/reference/rpc/v26/MutateCampaignsRequest");
    expect(String(await handler("campaignDrafts")(["listAsyncErrors", "-h"], ctx))).toContain("query parameters: pageSize, pageToken");
    const bodyless = String(await handler("customers")(["listAccessibleCustomers", "help"], ctx));
    expect(bodyless).toContain("(none: the request has no body)");
    expect(bodyless).not.toContain("--confirm");
    expect(bodyless).toContain("ListAccessibleCustomersResponse");
    expect(calls).toHaveLength(0); // help never touches the network
  });

  it("presents mutate results, partial failures, empty responses, and paged envelopes", async () => {
    const ok = contextFor(() => ({ body: { results: [{ resourceName: "customers/1234567890/campaigns/1" }, { resourceName: "customers/1234567890/campaigns/2", campaign: { name: "x" } }] } }));
    const result = out(await handler("campaigns")(["mutate", "--operations", "[{}]", "--confirm"], ok.ctx));
    expect(result["count"]).toBe(2);
    expect(result["results"]).toEqual([
      { id: 1, resource_name: "customers/1234567890/campaigns/1" },
      { id: 2, resource_name: "customers/1234567890/campaigns/2" },
    ]);
    expect(helpOf(result)).toContain("search --resource campaign");

    const partial = contextFor(() => ({
      body: {
        results: [{ resourceName: "customers/1234567890/campaigns/1" }],
        partialFailureError: { code: 400, message: "p", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { campaignError: "DUPLICATE_CAMPAIGN_NAME" }, message: "dup", location: { fieldPathElements: [{ fieldName: "operations", index: 1 }] } }] }] },
      },
    }));
    const pr = out(await handler("campaigns")(["mutate", "--operations", "[{}]", "--confirm"], partial.ctx));
    expect(pr["partial_failure_count"]).toBe(1);
    expect(rows(pr["partial_failures"])[0]).toMatchObject({ code: "campaign_error.DUPLICATE_CAMPAIGN_NAME", field: "operations[1]" });
    expect(helpOf(pr)).toContain("partialFailure");

    const empty = contextFor(() => ({ body: {} }));
    const er = out(await handler("campaigns")(["mutate", "--operations", "[{}]", "--confirm"], empty.ctx));
    expect(er["result"]).toContain("applied");

    const paged = contextFor(() => ({ body: { results: [{ name: "metrics.clicks" }], nextPageToken: "n", totalResultsCount: "5" } }));
    const gr = out(await handler("googleAdsFields")(["search", "--body", '{"query":"SELECT name"}'], paged.ctx));
    expect(gr["next_page_token"]).toBe("n");
    expect(gr["total_results_count"]).toBe(5);
    expect(gr["results"]).toEqual([{ name: "metrics.clicks" }]);

    const list = contextFor(() => ({ body: [{ name: "customers/1/paymentsAccounts/2" }] }));
    const lr = out(await handler("paymentsAccounts")(["list"], list.ctx));
    expect(lr["count"]).toBe(1);
    const listEmpty = contextFor(() => ({ body: [] }));
    expect(out(await handler("paymentsAccounts")(["list"], listEmpty.ctx))["result"]).toContain("0 items");
    const raw = contextFor(() => ({ body: { name: "customers/1/operations/op", done: false } }));
    expect(out(await handler("operations")(["get", "op"], raw.ctx))["get"]).toMatchObject({ name: "customers/1/operations/op" });
  });

  it("executeMethod needs credentials before building or sending anything", async () => {
    const bare = unauthenticatedContext();
    await expect(executeMethod(bare, resolveResource("campaigns")!, resolveResource("campaigns")!.methods[0]!, { customer: "1", ids: [], sets: {}, dryRun: false }, { json: false, full: false, confirmed: true, timeoutMs: 1000 })).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
  });
});

describe("home / resources / api / reference / discovery", () => {
  it("home: unauthenticated guidance, then live customer data with graceful degradation", async () => {
    const unauth = out(await homeCommand([], unauthenticatedContext()));
    expect(unauth["auth"]).toBe("none");
    expect(String(unauth["setup"])).toContain("GOOGLE_APPLICATION_CREDENTIALS");
    // No developer token: the home view goes live (tokens were sunset on 2026-09-09) and does not report one.
    const noToken = contextFor((call) => (call.path === "customers:listAccessibleCustomers" ? { body: { resourceNames: ["customers/1234567890"] } } : undefined), { developerToken: undefined });
    const nt = out(await homeCommand([], noToken.ctx));
    expect(nt["developer_token"]).toBeUndefined();
    expect(nt["customer"]).toMatchObject({ id: "1234567890" });
    expect(noToken.calls.length).toBeGreaterThan(0);
    expect(out(await homeCommand([], contextFor().ctx))["developer_token"]).toContain("optional");

    const { ctx } = contextFor((call) => {
      if (call.path === "customers:listAccessibleCustomers") return { body: { resourceNames: ["customers/1234567890"] } };
      if (call.kind !== "stream") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      // GAQL returns one row per campaign; the account total is the separate `FROM customer ... WHERE segments.date` query.
      if (q.includes("FROM customer WHERE segments.date")) return { stream: [{ results: [{ metrics: { clicks: "9", impressions: "120", costMicros: "300", conversions: 2, conversionsValue: 42.5 } }] }] };
      if (q.includes("FROM customer")) return { stream: [{ results: [{ customer: { id: "1234567890", descriptiveName: "Acme", manager: false, currencyCode: "USD", timeZone: "Etc/UTC", status: "ENABLED", testAccount: false } }] }] };
      if (q.includes("ORDER BY metrics.cost_micros")) return { stream: [{ results: [{ campaign: { id: "1", name: "Top", status: "ENABLED" }, metrics: { clicks: "5", costMicros: "250" } }] }] };
      if (q.includes("campaign.status, metrics")) {
        return {
          stream: [
            { results: [{ campaign: { status: "ENABLED" }, metrics: { clicks: "5", costMicros: "250", impressions: "100", conversions: 1 } }, { campaign: { status: "PAUSED" }, metrics: { clicks: "4", costMicros: "50", impressions: "20", conversions: 1 } }] },
            { results: [{ campaign: { status: "ENABLED" }, metrics: { clicks: "0", costMicros: "0", impressions: "0", conversions: 0 } }] },
          ],
        };
      }
      return { stream: [{ results: [] }] };
    }, { customerId: undefined });
    const home = out(await homeCommand([], ctx));
    expect(home["customer"]).toMatchObject({ id: "1234567890", name: "Acme", source: "auto" });
    expect(home["last_7_days"]).toEqual({ clicks: 9, impressions: 120, cost_micros: 300, conversions: 2, conversions_value: 42.5 });
    expect(rows(home["campaigns_by_status"])).toEqual([
      { status: "ENABLED", campaigns: 2, clicks: 5, cost_micros: 250 },
      { status: "PAUSED", campaigns: 1, clicks: 4, cost_micros: 50 },
    ]);
    expect(rows(home["top_campaigns"])[0]).toMatchObject({ id: 1, name: "Top" });
    expect(helpOf(home)).toContain("google-ads-axi search");

    const failing = contextFor((call) => (call.path === "customers:listAccessibleCustomers" ? { error: new AxiError("no access", "AUTH_REQUIRED") } : undefined));
    const degraded = out(await homeCommand([], failing.ctx));
    expect(String(degraded["accounts"])).toContain("unavailable");
  });

  it("home: a manager account lists its client accounts and never asks for metrics", async () => {
    const { ctx, calls } = contextFor((call) => {
      if (call.path === "customers:listAccessibleCustomers") return { body: { resourceNames: ["customers/1234567890"] } };
      if (call.kind !== "stream") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      if (q.includes("FROM customer_client")) {
        return { stream: [{ results: [{ customerClient: { id: "9604864041", descriptiveName: "Essentials", status: "ENABLED", manager: false, currencyCode: "USD", timeZone: "America/Los_Angeles" } }, { customerClient: { id: "4777237011", descriptiveName: "Media", status: "ENABLED", manager: false, currencyCode: "USD", timeZone: "America/New_York" } }] }] };
      }
      if (q.includes("FROM customer")) return { stream: [{ results: [{ customer: { id: "1234567890", descriptiveName: "North Fiord", manager: true, currencyCode: "USD", timeZone: "America/New_York", status: "ENABLED", testAccount: false } }] }] };
      throw new Error(`manager home must not query metrics, got: ${q}`);
    }, { customerId: undefined });
    const home = out(await homeCommand([], ctx));
    expect(home["customer"]).toMatchObject({ id: "1234567890", name: "North Fiord", manager: true, source: "auto" });
    expect(rows(home["clients"])).toEqual([
      { id: 9604864041, name: "Essentials", status: "ENABLED", manager: false, currency: "USD" },
      { id: 4777237011, name: "Media", status: "ENABLED", manager: false, currency: "USD" },
    ]);
    expect(home).not.toHaveProperty("last_7_days");
    expect(home).not.toHaveProperty("top_campaigns");
    expect(helpOf(home)).toContain("--customer <client id>");
    expect(queries(calls).filter((q) => q.includes("metrics"))).toHaveLength(0);

    const empty = contextFor((call) => {
      if (call.path === "customers:listAccessibleCustomers") return { body: { resourceNames: ["customers/1234567890"] } };
      if (call.kind !== "stream") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      return { stream: [{ results: q.includes("FROM customer_client") ? [] : [{ customer: { id: "1234567890", descriptiveName: "Empty MCC", manager: true } }] }] };
    }, { customerId: undefined });
    const none = out(await homeCommand([], empty.ctx));
    expect(none["result"]).toContain("no direct client accounts");
  });

  it("resources lists the catalog without credentials; api is a gated raw escape hatch", async () => {
    const grouped = out(await resourcesCommand(["--group", "campaigns"]));
    expect(grouped["count"]).toBeGreaterThan(10);
    expect(rows(grouped["resources"]).every((r) => r["group"] === "campaigns")).toBe(true);
    const all = out(await resourcesCommand([]));
    expect(all["count"]).toBe(101);
    expect(rows(all["groups"]).length).toBeGreaterThan(5);
    expect(JSON.parse(await resourcesCommand(["--json"]) as string)).toMatchObject({ count: 101 });
    await expect(resourcesCommand(["--group", "nope"]), undefined).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String((await resourcesCommand(["x"]))["help_text"])).toContain("unexpected argument");

    const { ctx, calls } = contextFor((call) => (call.path === "customers/1234567890/paymentsAccounts" ? { body: [{ name: "customers/1/paymentsAccounts/2" }] } : { body: { results: [] } }));
    const got = out(await apiCommand(["get", "customers/1234567890/paymentsAccounts"], ctx));
    expect(calls[0]).toMatchObject({ method: "GET", path: "customers/1234567890/paymentsAccounts" });
    expect(got["status"]).toBe(200);
    expect(got["request"]).toBe("GET /v26/customers/1234567890/paymentsAccounts");
    await expect(apiCommand(["post", "customers/1234567890/campaignBudgets:mutate", "--body", "{}"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(apiCommand(["post", "customers/1/campaigns:mutate"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(apiCommand(["post", "../etc", "--body", "{}", "--confirm"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const posted = out(await apiCommand(["post", "v26/customers/1234567890/campaigns:mutate", "--body", '{"operations":[]}', "--confirm", "--query", "x=1"], ctx));
    expect(calls[1]).toMatchObject({ method: "POST", path: "customers/1234567890/campaigns:mutate", body: { operations: [] } });
    expect(posted["request"]).toContain("POST /v26/");
    expect(String(await apiCommand([], ctx))).toContain("raw Google Ads REST escape hatch");
    const bare = unauthenticatedContext();
    await expect(apiCommand(["get", "x"], bare)).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
  });

  it("reference and discovery parse public docs without credentials", async () => {
    expect(String(await referenceCommand([]))).toContain("reference metrics");
    expect(helpOf(await referenceCommand(["release-notes"]))).toContain("release-notes --version");
    const metricsDoc = "## metrics.clicks\n\nField descriptionClicks.\nCategory`METRIC` Data Type`INT64` CapabilitiesSelectable: True  \nFilterable: True  \nSortable: False  \nRepeated: False Selectable with\n\n**Resources:** [campaign](u)\n\n**Segments:** segments.date\n\n## metrics.conversions\n\nField descriptionConversions.\nCategory`METRIC` Data Type`DOUBLE` CapabilitiesSelectable: True  \nFilterable: False  \nSortable: True  \nRepeated: False Selectable with\n";
    const original = globalThis.fetch;
    const discoveryDoc = { title: "Google Ads API", version: "v26", revision: "20261216", rootUrl: "https://googleads.googleapis.com/", resources: { customers: { methods: { listAccessibleCustomers: {}, mutate: {} } } }, schemas: { a: 1, b: 2 } };
    globalThis.fetch = (async (url: string) => ({
      ok: true,
      status: 200,
      text: async () => (String(url).includes("release-notes") ? "| Version | Release date | Breaking changes | Features and updates | Proto difference table |\n|---|---|---|---|---|\n| **[v26.3](u)** (Latest) | 2026-12-09 | None (minor release) | [f](u) | [d](u) |\n\n### v26.3 (2026-12-09)\n\n| Features and updates | Type | Description |\n|---|---|---|\n| Lift metrics | New metrics | Added lift outcome metrics. |\n" : metricsDoc),
      json: async () => discoveryDoc,
    })) as unknown as typeof fetch;
    try {
      const metrics = out(await referenceCommand(["metrics", "--search", "click"]));
      expect(metrics["count"]).toBe(1);
      expect(rows(metrics["metrics"])[0]).toMatchObject({ name: "metrics.clicks", type: "INT64", desc: "Clicks." });
      expect(metrics["not_sortable"]).toEqual(["metrics.clicks"]);
      const notes = out(await referenceCommand(["release-notes"]));
      expect(notes["latest"]).toBe("v26.3");
      const one = out(await referenceCommand(["release-notes", "--version", "v26.3"]));
      expect(rows(one["features"])[0]).toMatchObject({ feature: "Lift metrics", type: "New metrics" });
      await expect(referenceCommand(["release-notes", "--version", "v99"]), undefined).rejects.toMatchObject({ code: "NOT_FOUND" });
      const segments = (await referenceCommand(["segments", "--json"])) as string;
      expect(JSON.parse(segments as string)).toMatchObject({ count: 2 });
      const discovery = out(await discoveryCommand([]));
      expect(discovery["methods"]).toBe(2);
      expect(discovery["catalog_source"]).toContain("v26");
      await expect(discoveryCommand(["--version", "26"]), undefined).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
      expect(JSON.parse((await discoveryCommand(["--json"])) as string)).toMatchObject({ version: "v26", methods: 2 });
      globalThis.fetch = (async () => ({ ok: false, status: 500, text: async () => "" })) as unknown as typeof fetch;
      await expect(referenceCommand(["metrics"]), undefined).rejects.toMatchObject({ code: "NETWORK_ERROR" });
      await expect(discoveryCommand([]), undefined).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    } finally {
      globalThis.fetch = original;
    }
  });
});
