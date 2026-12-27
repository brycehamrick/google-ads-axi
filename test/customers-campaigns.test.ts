import { describe, expect, it } from "vitest";
import { customersCommand } from "../src/commands/customers.js";
import { campaignsCommand } from "../src/commands/campaigns.js";
import { batch, contextFor, firstQuery, helpOf, mutateCalls, out, queries, rows } from "./helpers.js";

describe("customers", () => {
  it("lists accessible customers with next steps, or a definitive empty state", async () => {
    const { ctx } = contextFor(() => ({ body: { resourceNames: ["customers/1234567890", "customers/222"] } }));
    const result = out(await customersCommand(["list"], ctx));
    expect(result["count"]).toBe(2);
    expect(result["customers"]).toEqual(["1234567890", "222"]);
    expect(helpOf(result)).toContain("customers get 1234567890");
    const empty = contextFor(() => ({ body: { resourceNames: [] } }));
    const none = out(await customersCommand(["list"], empty.ctx));
    expect(none["result"]).toContain("0 accounts");
    expect(String(await customersCommand([], ctx))).toContain("customers list");
    await expect(customersCommand(["list", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("gets a customer and hints at login-customer-id for managers", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [batch({ customer: { id: "1234567890", descriptiveName: "Acme", manager: true, currencyCode: "USD", timeZone: "Etc/UTC", status: "ENABLED", testAccount: false, autoTaggingEnabled: true, finalUrlSuffix: "", trackingUrlTemplate: "{lpurl}?x=1" } })] }
        : undefined,
    );
    const result = out(await customersCommand(["get", "1234567890"], ctx));
    expect(firstQuery(calls)).toContain("FROM customer");
    expect(result["customer"]).toEqual({ id: 1234567890, name: "Acme", status: "ENABLED", manager: true, test_account: false, currency: "USD", time_zone: "Etc/UTC", auto_tagging_enabled: true, tracking_url_template: "{lpurl}?x=1" });
    expect(helpOf(result)).toContain("--login-customer-id 1234567890");
    await expect(customersCommand(["get", "abc"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(customersCommand(["get", "1", "2"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const missing = contextFor((call) => (call.kind === "stream" ? { stream: [{ results: [] }] } : undefined));
    expect(out(await customersCommand(["get", "1"], missing.ctx))["result"]).toContain("no rows");
  });

  it("lists client accounts under a manager with level filtering", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [batch({ customerClient: { id: "2", descriptiveName: "Kid", manager: false, level: 1, status: "ENABLED", currencyCode: "EUR", timeZone: "Europe/Berlin" } })] }
        : undefined,
    );
    const result = out(await customersCommand(["clients", "--customer", "111"], ctx));
    expect(calls[0]?.path).toBe("customers/111/googleAds:searchStream");
    expect(firstQuery(calls)).toContain("FROM customer_client WHERE customer_client.level = 1 LIMIT 1000");
    expect(result["count"]).toBe(1);
    expect(rows(result["clients"])[0]).toMatchObject({ id: 2, name: "Kid", level: 1 });
    await customersCommand(["clients", "--level", "all"], ctx);
    expect(queries(calls)[1]).not.toContain("WHERE");
    await expect(customersCommand(["clients", "--level", "9"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("falls through to the generic engine for other verbs", async () => {
    const { ctx, calls } = contextFor();
    await customersCommand(["mutate", "--body", JSON.stringify({ operation: { update: { resourceName: "customers/1234567890", descriptiveName: "Renamed" }, updateMask: "descriptive_name" } }), "--confirm"], ctx);
    expect(mutateCalls(calls, ":mutate")[0]?.body).toEqual({ operation: { update: { resourceName: "customers/1234567890", descriptiveName: "Renamed" }, updateMask: "descriptive_name" } });
    await expect(customersCommand(["mutate", "--operations", "[{}]", "--confirm"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("--body") });
    await expect(customersCommand(["frobnicate"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await customersCommand(["--help"], ctx))).toContain("customers mutate");
  });
});

describe("customer resolution", () => {
  it("flag > env > auto-detect (single account); many accounts require a flag", async () => {
    const single = contextFor(undefined, { customerId: undefined });
    await campaignsCommand(["list", "--limit", "1"], single.ctx);
    expect(single.calls[0]?.path).toBe("customers:listAccessibleCustomers");
    expect(firstQuery(single.calls)).toContain("FROM campaign");

    const many = contextFor(() => ({ body: { resourceNames: ["customers/1", "customers/2", "customers/3"] } }), { customerId: undefined });
    await expect(campaignsCommand(["list"], many.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("3 accounts are accessible") });

    const none = contextFor(() => ({ body: { resourceNames: [] } }), { customerId: undefined });
    await expect(campaignsCommand(["list"], none.ctx)).rejects.toMatchObject({ code: "NOT_FOUND" });

    const env = contextFor(undefined, { customerId: "555" });
    await campaignsCommand(["list", "--limit", "1"], env.ctx);
    expect(env.calls.some((c) => c.path === "customers:listAccessibleCustomers")).toBe(false);
    expect(env.calls[0]?.path).toBe("customers/555/googleAds:searchStream");
  });
});

describe("campaigns", () => {
  it("lists campaigns (REMOVED hidden) with optional metrics and enum validation", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [batch({ campaign: { id: "1", name: "Alpha", status: "ENABLED", advertisingChannelType: "SEARCH", biddingStrategyType: "MAXIMIZE_CONVERSIONS" }, metrics: { impressions: "10", clicks: "2", costMicros: "500", conversions: 1 } })] }
        : undefined,
    );
    const result = out(await campaignsCommand(["list", "--metrics", "--status", "enabled", "--channel", "performance-max", "--period", "2026-01-01..2026-01-31", "--order-by", "metrics.clicks DESC"], ctx));
    expect(firstQuery(calls)).toBe(
      "SELECT campaign.id,campaign.name,campaign.status,campaign.advertising_channel_type,campaign.bidding_strategy_type,metrics.impressions,metrics.clicks,metrics.cost_micros,metrics.conversions FROM campaign WHERE segments.date BETWEEN '2026-01-01' AND '2026-01-31' AND campaign.status = 'ENABLED' AND campaign.advertising_channel_type = 'PERFORMANCE_MAX' ORDER BY metrics.clicks DESC LIMIT 50",
    );
    expect(result["period"]).toContain("BETWEEN");
    expect(rows(result["campaigns"])[0]).toMatchObject({ id: 1, name: "Alpha", channel: "SEARCH", clicks: 2, cost_micros: 500 });
    expect(helpOf(result)).toContain("campaigns get 1 --metrics");
    for (const bad of [["--status", "ZEBRA"], ["--channel", "TV"], ["--period", "yesterday"], ["--period", "LAST_7_DAYS"], ["--order-by", "a; b"], ["--fields", "campaign.id"]]) {
      await expect(campaignsCommand(["list", ...bad], ctx), bad.join(" ")).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    }
    const plain = contextFor((call) => (call.kind === "stream" ? { stream: [batch({ campaign: { id: "1", name: "A", status: "PAUSED" } })] } : undefined));
    await campaignsCommand(["list"], plain.ctx);
    expect(firstQuery(plain.calls)).toContain("WHERE campaign.status != 'REMOVED' ORDER BY campaign.name LIMIT 50");
  });

  it("gets a campaign with attributes and separate metrics, or reports not found", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [batch(call.body && String((call.body as Record<string, unknown>)["query"]).includes("campaign_budget") ? { campaign: { id: "9", name: "C", status: "ENABLED", servingStatus: "SERVING", advertisingChannelType: "DISPLAY", biddingStrategyType: "MANUAL_CPC", startDate: "", endDate: "", trackingUrlTemplate: "{lpurl}" }, campaignBudget: { amountMicros: "10000000" } } : { metrics: { impressions: "1", clicks: "1", costMicros: "2", conversions: 0 } })] }
        : undefined,
    );
    const result = out(await campaignsCommand(["get", "9", "--metrics"], ctx));
    expect(queries(calls)[0]).toBe("SELECT campaign.id,campaign.name,campaign.status,campaign.serving_status,campaign.advertising_channel_type,campaign.bidding_strategy_type,campaign.start_date,campaign.end_date,campaign_budget.amount_micros,campaign.tracking_url_template,campaign.final_url_suffix FROM campaign WHERE campaign.id = 9");
    expect(queries(calls)[1]).toBe("SELECT metrics.impressions,metrics.clicks,metrics.cost_micros,metrics.conversions FROM campaign WHERE campaign.id = 9 AND segments.date DURING LAST_7_DAYS");
    expect(result["campaign"]).toMatchObject({ id: 9, name: "C", budget_amount_micros: 10000000, tracking_url_template: "{lpurl}" });
    expect(result["campaign"]).not.toHaveProperty("start_date");
    expect(result["metrics"]).toMatchObject({ impressions: 1, clicks: 1 });
    expect(helpOf(result)).toContain("campaigns mutate");
    await expect(campaignsCommand(["get"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const missing = contextFor((call) => (call.kind === "stream" ? { stream: [{ results: [] }] } : undefined));
    expect(out(await campaignsCommand(["get", "9"], missing.ctx))["result"]).toContain("not found");
  });

  it("falls through to the generic engine (mutate dry run) and validates it", async () => {
    const { ctx, calls } = contextFor();
    const result = out(await campaignsCommand(["mutate", "--operations", '[{"create":{"name":"N"}}]', "--dry-run"], ctx));
    const call = mutateCalls(calls)[0];
    expect(call?.path).toBe("customers/1234567890/campaigns:mutate");
    expect((call?.body as Record<string, unknown>)["validateOnly"]).toBe(true);
    expect(result["dry_run"]).toContain("nothing committed");
    await expect(campaignsCommand(["mutate", "--operations", "[]"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(mutateCalls(calls)).toHaveLength(1);
  });
});
