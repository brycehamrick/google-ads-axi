import { describe, expect, it } from "vitest";
import { searchCommand } from "../src/commands/search.js";
import { fieldsCommand, resourceFields } from "../src/commands/fields.js";
import { batch, contextFor, firstQuery, helpOf, mutateCalls, out, queries, rows, unauthenticatedContext } from "./helpers.js";

const row = (campaign: Record<string, unknown>, metrics?: Record<string, unknown>) => ({ campaign, ...(metrics ? { metrics } : {}) });

describe("search", () => {
  it("shows help with no arguments and refuses unknown flags / positionals", async () => {
    const { ctx } = contextFor();
    expect(String(await searchCommand([], ctx))).toContain("google-ads-axi search - GAQL reporting");
    await expect(searchCommand(["--nope"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--query", "SELECT a FROM b", "extra"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("builds the MCP's structured GAQL and streams flat rows with int64 strings as numbers", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? {
            stream: [
              batch([row({ id: "123", name: "Alpha" }, { clicks: "45", costMicros: "1200000" }), row({ id: "124", name: "Beta" }, { clicks: "3", costMicros: "1000" })], "campaign.id,campaign.name,metrics.clicks,metrics.cost_micros"),
              { queryResourceConsumption: "2", requestId: "r1" },
            ],
          }
        : undefined,
    );
    const result = out(
      await searchCommand(
        ["--resource", "campaign", "--fields", "campaign.id,campaign.name", "--fields", "metrics.clicks,metrics.cost_micros", "--where", "campaign.status = 'ENABLED'", "--where", "segments.date DURING LAST_7_DAYS", "--order-by", "metrics.clicks DESC", "--limit", "10"],
        ctx,
      ),
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]?.path).toBe("customers/1234567890/googleAds:searchStream");
    expect((calls[0]?.body as Record<string, unknown>)["query"]).toBe(
      "SELECT campaign.id,campaign.name,metrics.clicks,metrics.cost_micros FROM campaign WHERE campaign.status = 'ENABLED' AND segments.date DURING LAST_7_DAYS ORDER BY metrics.clicks DESC LIMIT 10 PARAMETERS omit_unselected_resource_names=true",
    );
    expect(result["count"]).toBe(2);
    expect(result["rows"]).toEqual([
      { "campaign.id": 123, "campaign.name": "Alpha", "metrics.clicks": 45, "metrics.cost_micros": 1200000 },
      { "campaign.id": 124, "campaign.name": "Beta", "metrics.clicks": 3, "metrics.cost_micros": 1000 },
    ]);
    expect(result["resource_cost"]).toBe("2");
    expect(helpOf(result)).toContain("fields campaign");
  });

  it("runs a raw --query untouched except for --limit, and supports --no-omit-unselected only in structured mode", async () => {
    const { ctx, calls } = contextFor();
    await searchCommand(["--query", "SELECT campaign.id FROM campaign WHERE campaign.name = 'x'", "--limit", "5"], ctx);
    expect(firstQuery(calls)).toBe("SELECT campaign.id FROM campaign WHERE campaign.name = 'x' LIMIT 5");
    await searchCommand(["--query", "SELECT campaign.id FROM campaign LIMIT 99", "--limit", "5"], ctx);
    expect(queries(calls)[1]).toBe("SELECT campaign.id FROM campaign LIMIT 5");
    await expect(searchCommand(["--query", "SELECT a FROM b", "--resource", "campaign"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--query", "DROP TABLE"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--resource", "campaign"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--resource", "campaign", "--fields", "campaign"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--resource", "Campaign!", "--fields", "campaign.id"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const { ctx: ctx2, calls: calls2 } = contextFor();
    await searchCommand(["--resource", "campaign", "--fields", "campaign.id", "--no-omit-unselected"], ctx2);
    expect(firstQuery(calls2)).toBe("SELECT campaign.id FROM campaign");
  });

  it("stops at --max-rows and says so; prints a definitive empty state", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [batch(Array.from({ length: 3 }, (_, i) => row({ id: String(i) }))), batch([row({ id: "3" })]), batch([row({ id: "4" })])] }
        : undefined,
    );
    const result = out(await searchCommand(["--query", "SELECT campaign.id FROM campaign", "--max-rows", "3"], ctx));
    expect(rows(result["rows"])).toHaveLength(3);
    expect(String(result["truncated"])).toContain("--max-rows");
    expect(helpOf(result)).toContain("More rows");
    const { ctx: emptyCtx } = contextFor((call) => (call.kind === "stream" ? { stream: [{ results: [] }] } : undefined));
    const empty = out(await searchCommand(["--query", "SELECT campaign.id FROM campaign"], emptyCtx));
    expect(empty["count"]).toBe(0);
    expect(empty["result"]).toBe("0 rows matched the query");
  });

  it("uses paged mode for --page-token / --total, validates --mode, and --json returns raw rows", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.path.endsWith("googleAds:search")
        ? { body: { results: [row({ id: "1", resourceName: "customers/1/campaigns/1" })], fieldMask: "campaign.id,campaign.resourceName", nextPageToken: "tok", totalResultsCount: "77" } }
        : undefined,
    );
    const result = out(await searchCommand(["--query", "SELECT campaign.id FROM campaign", "--page-token", "abc", "--total"], ctx));
    expect(calls[0]?.method).toBe("POST");
    expect(calls[0]?.path).toBe("customers/1234567890/googleAds:search");
    expect(calls[0]?.body).toEqual({ query: "SELECT campaign.id FROM campaign", pageToken: "abc", searchSettings: { returnTotalRowCount: true } });
    expect(result["next_page_token"]).toBe("tok");
    expect(result["total_results_count"]).toBe(77);
    expect(rows(result["rows"])[0]).toEqual({ "campaign.id": 1 });
    await expect(searchCommand(["--query", "SELECT a FROM b", "--mode", "stream", "--total"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(searchCommand(["--query", "SELECT a FROM b", "--mode", "sideways"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const { ctx: jsonCtx } = contextFor();
    const json = await searchCommand(["--query", "SELECT a FROM b", "--mode", "page", "--json"], jsonCtx);
    expect(typeof json).toBe("string");
    expect(JSON.parse(json as string)).toMatchObject({ results: [], field_mask: [] });
  });

  it("passes --summary-row and --validate through to the request", async () => {
    const { ctx, calls } = contextFor();
    const validated = out(await searchCommand(["--query", "SELECT a FROM b", "--validate"], ctx));
    expect(validated["valid"]).toBe(true);
    expect((calls[0]?.body as Record<string, unknown>)["validateOnly"]).toBe(true);
    await searchCommand(["--query", "SELECT a FROM b", "--summary-row"], ctx);
    expect((calls[1]?.body as Record<string, unknown>)["summaryRowSetting"]).toBe("SUMMARY_ROW_WITH_RESULTS");
    await expect(searchCommand(["--query", "SELECT a FROM b", "--period", "LAST_7_DAYS"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("needs credentials before touching the client and honours --customer", async () => {
    const bare = unauthenticatedContext();
    await expect(searchCommand(["--query", "SELECT a FROM b"], bare)).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
    const { ctx, calls } = contextFor();
    await searchCommand(["--query", "SELECT a FROM b", "--customer", "987-654-3210"], ctx);
    expect(calls[0]?.path).toBe("customers/9876543210/googleAds:searchStream");
    await expect(searchCommand(["--query", "SELECT a FROM b", "--customer", "abc"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("fields", () => {
  it("helps with no args and routes subcommands", async () => {
    const { ctx } = contextFor();
    expect(String(await fieldsCommand([], ctx))).toContain("google-ads-axi fields -");
    await expect(fieldsCommand(["get"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("runs the MCP's two metadata queries (attributes + selectable_with) with a category fallback", async () => {
    const { AxiError } = await import("axi-sdk-js");
    const field = (name: string, category: string, extra: Record<string, unknown> = {}) => ({ name, category, selectable: true, filterable: true, sortable: category !== "METRIC", dataType: category === "RESOURCE" ? "RESOURCE_NAME" : "INT64", ...extra });
    const { ctx, calls } = contextFor((call) => {
      if (call.path !== "googleAdsFields:search") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      if (q.includes("category = 'ATTRIBUTE'")) return { body: { results: [field("campaign.id", "ATTRIBUTE"), field("campaign.name", "ATTRIBUTE"), field("campaign.bidding_strategy_type", "ATTRIBUTE", { dataType: "ENUM", filterable: false })], nextPageToken: "" } };
      if (q.includes("selectable_with")) return { body: { results: [field("metrics.clicks", "METRIC"), field("segments.date", "SEGMENT"), field("campaign.id", "ATTRIBUTE")], nextPageToken: "" } };
      return { body: { results: [] } };
    });
    const result = out(await fieldsCommand(["campaign"], ctx));
    expect(calls).toHaveLength(2);
    expect((calls[0]?.body as Record<string, unknown>)["query"]).toBe("SELECT name, category, selectable, filterable, sortable, data_type, is_repeated WHERE name LIKE 'campaign.%' AND category = 'ATTRIBUTE'");
    expect((calls[1]?.body as Record<string, unknown>)["query"]).toBe("SELECT name, category, selectable, filterable, sortable, data_type, is_repeated WHERE selectable_with CONTAINS ANY('campaign')");
    expect(result["resource"]).toBe("campaign");
    expect(result["counts"]).toEqual({ attributes: 3, metrics: 1, segments: 1 });
    expect(result["attributes"]).toEqual(["campaign.bidding_strategy_type", "campaign.id", "campaign.name"]);
    expect(result["metrics"]).toEqual(["metrics.clicks"]);
    expect(result["segments"]).toEqual(["segments.date"]);
    expect(result["not_filterable"]).toEqual(["campaign.bidding_strategy_type"]);
    expect(result["not_sortable"]).toEqual(["metrics.clicks"]);
    expect(helpOf(result)).toContain("google-ads-axi search --resource campaign");

    // Fallback when the category filter is rejected: retry without it and filter by prefix.
    const fb = contextFor((call) => {
      if (call.path !== "googleAdsFields:search") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      if (q.includes("category = 'ATTRIBUTE'")) return { error: new AxiError("unsupported", "VALIDATION_ERROR") };
      if (q.includes("name LIKE 'campaign.%'")) return { body: { results: [field("campaign.id", "ATTRIBUTE"), field("customer.id", "ATTRIBUTE")] } };
      return { body: { results: [] } };
    });
    const fallback = out(await fieldsCommand(["campaign"], fb.ctx));
    expect(fb.calls).toHaveLength(3);
    expect(fallback["attributes"]).toEqual(["campaign.id"]);
  });

  it("resourceFields pages through results and --describe renders a table", async () => {
    const page = (n: number) => ({ body: { results: Array.from({ length: n }, (_, i) => ({ name: `campaign.f${i}`, category: "ATTRIBUTE", selectable: true, filterable: true, sortable: true, dataType: "STRING" })), nextPageToken: n === 1000 ? "next" : "" } });
    const { ctx, calls } = contextFor((call) => {
      if (call.path !== "googleAdsFields:search") return undefined;
      const q = String((call.body as Record<string, unknown>)["query"]);
      if (q.includes("category = 'ATTRIBUTE'")) return (call.body as Record<string, unknown>)["pageToken"] === "next" ? page(2) : page(1000);
      return { body: { results: [] } };
    });
    const fields = await resourceFields(ctx, "campaign", { timeoutMs: 1000 });
    expect(fields).toHaveLength(1002);
    expect(calls).toHaveLength(3);
    const described = out(await fieldsCommand(["campaign", "--describe", "--limit", "3"], ctx));
    expect(rows(described["fields"])[0]).toEqual({ name: "campaign.f0", type: "STRING" });
  });

  it("lists resources, gets one field, and runs raw searches", async () => {
    const { ctx, calls } = contextFor((call) => {
      if (call.path === "googleAdsFields:search") return { body: { results: [{ name: "campaign", category: "RESOURCE" }, { name: "ad_group", category: "RESOURCE" }] } };
      if (call.path === "googleAdsFields/metrics.clicks") return { body: { name: "metrics.clicks", category: "METRIC", dataType: "INT64", selectable: true, filterable: true, sortable: true, selectableWith: ["campaign", "ad_group"], metrics: ["metrics.clicks"] } };
      return undefined;
    });
    const resources = out(await fieldsCommand(["resources"], ctx));
    expect(resources["count"]).toBe(2);
    expect(resources["resources"]).toEqual(["ad_group", "campaign"]);
    expect(helpOf(resources)).toContain("google-ads-axi fields ad_group");
    const got = out(await fieldsCommand(["get", "metrics.clicks"], ctx));
    expect(got["name"]).toBe("metrics.clicks");
    expect(got["capabilities"]).toEqual({ selectable: true, filterable: true, sortable: true, repeated: false });
    expect(got["selectable_with"]).toEqual(["campaign", "ad_group"]);
    await expect(fieldsCommand(["get", "not a field"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const searched = out(await fieldsCommand(["search", "--query", "SELECT name WHERE name LIKE 'x.%'"], ctx));
    expect(searched["count"]).toBe(2);
    await expect(fieldsCommand(["search"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(fieldsCommand(["search", "--query", "DELETE"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(fieldsCommand(["BadResource"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(mutateCalls(calls)).toHaveLength(0);
    const empty = contextFor(() => ({ body: { results: [] } }));
    const none = out(await fieldsCommand(["campaign"], empty.ctx));
    expect(none["result"]).toContain("0 fields");
    expect(helpOf(none)).toContain("fields resources");
  });
});
