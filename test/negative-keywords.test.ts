import { describe, expect, it } from "vitest";
import { negativeKeywordsCommand, parseKeywordSpecs } from "../src/commands/negative-keywords.js";
import { contextFor, firstQuery, helpOf, mutateCalls, out, queries, rows } from "./helpers.js";

const checksumOf = (value: unknown): string => String(out(value)["checksum"]);

/** Scripted GAQL answers for the guardrail lookups. */
function guardrailResponder(call: { kind: string; path: string; body: unknown }): unknown {
  if (call.kind !== "stream") return undefined;
  const q = String((call.body as Record<string, unknown>)["query"]);
  const one = (row: Record<string, unknown>) => [{ results: [row], fieldMask: "" }];
  if (q.includes("FROM shared_set")) return { stream: one({ sharedSet: { id: "555", name: "Competitors", type: "NEGATIVE_KEYWORDS", status: "ENABLED", memberCount: 12, referenceCount: 2 } }) };
  if (q.includes("FROM campaign_shared_set")) return { stream: one({ campaign: { id: "1", name: "Enabled One", status: "ENABLED" } }).concat(one({ campaign: { id: "2", name: "Paused", status: "PAUSED" } })) };
  if (q.includes("FROM campaign WHERE campaign.id IN")) return { stream: one({ campaign: { id: "77", name: "Target", status: "ENABLED" } }) };
  if (q.includes("FROM ad_group_criterion WHERE campaign.id IN")) return { stream: one({ adGroupCriterion: { keyword: { text: "free shipping deals", matchType: "PHRASE" } }, adGroup: { id: "10", name: "AG" }, campaign: { id: "1", name: "Enabled One" } }) };
  if (q.includes("FROM ad_group_criterion WHERE ad_group.id")) return { stream: one({ adGroupCriterion: { keyword: { text: "cheap shoes", matchType: "BROAD" } }, adGroup: { id: "456", name: "AG2" }, campaign: { id: "1", name: "C" } }) };
  if (q.includes("FROM campaign_criterion")) return { stream: one({ campaignCriterion: { resourceName: "customers/1234567890/campaignCriteria/1234567890~789", negative: true, type: "KEYWORD", keyword: { text: "old term", matchType: "EXACT" } } }) };
  if (q.includes("FROM shared_criterion WHERE shared_criterion.resource_name")) return { stream: one({ sharedCriterion: { resourceName: "customers/1234567890/sharedCriteria/555~789", type: "KEYWORD", keyword: { text: "x", matchType: "EXACT" } }, sharedSet: { type: "NEGATIVE_KEYWORDS" } }) };
  if (q.includes("FROM customer_negative_criterion")) return { stream: [{ results: [] }] };
  return { stream: [{ results: [] }] };
}

describe("negative-keywords", () => {
  it("parses --keyword specs and JSON batches with validation", () => {
    expect(parseKeywordSpecs(["EXACT:foo", "phrase:free shipping"], undefined, "c")).toEqual([
      { text: "foo", matchType: "EXACT" },
      { text: "free shipping", matchType: "PHRASE" },
    ]);
    expect(parseKeywordSpecs([], '[{"text":"a","matchType":"BROAD"},{"text":"b","match_type":"Exact"},"PHRASE:c"]', "c")).toEqual([
      { text: "a", matchType: "BROAD" },
      { text: "b", matchType: "EXACT" },
      { text: "c", matchType: "PHRASE" },
    ]);
    expect(() => parseKeywordSpecs(["foo"], undefined, "c")).toThrow(/MATCH:text/);
    expect(() => parseKeywordSpecs(["EXACT:"], undefined, "c")).toThrow(/empty text/);
    expect(() => parseKeywordSpecs(["BROADY:x"], undefined, "c")).toThrow(/match type/);
    expect(() => parseKeywordSpecs(["EXACT:Foo", "exact:foo"], undefined, "c")).toThrow(/duplicate/i);
    expect(() => parseKeywordSpecs([], "not json", "c")).toThrow(/JSON array/);
    expect(() => parseKeywordSpecs([], "{}", "c")).toThrow(/JSON array/);
    expect(() => parseKeywordSpecs([], undefined, "c")).toThrow(/required/);
  });

  it("lists negatives per level and never needs a mutation", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [{ results: [{ campaignCriterion: { resourceName: "customers/1234567890/campaignCriteria/1234567890~789", keyword: { text: "old term", matchType: "EXACT" } }, campaign: { id: "1234567890", name: "C" } }], fieldMask: "" }] }
        : undefined,
    );
    const result = out(await negativeKeywordsCommand(["list", "--level", "campaign", "--target", "1234567890", "--match", "exact"], ctx));
    expect(firstQuery(calls)).toBe("SELECT campaign_criterion.resource_name, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type, campaign.id, campaign.name FROM campaign_criterion WHERE campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE AND campaign.id = 1234567890 AND campaign_criterion.keyword.match_type = 'EXACT' ORDER BY campaign_criterion.keyword.text LIMIT 200");
    expect(rows(result["negative_keywords"])[0]).toMatchObject({ criterion_id: "789", parent_id: 1234567890, text: "old term", match: "EXACT" });
    expect(helpOf(result)).toContain("negative-keywords remove");
    expect(mutateCalls(calls)).toHaveLength(0);
    await expect(negativeKeywordsCommand(["list", "--level", "PLANET"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(negativeKeywordsCommand(["list", "--level", "CAMPAIGN", "--match", "NEAR"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await negativeKeywordsCommand([], ctx))).toContain("negative-keywords list");
  });

  it("add (CAMPAIGN): single-word BROAD warning + positive-keyword conflict check, then checksum-bound commit", async () => {
    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/campaignCriteria/1234567890~1" }, { resourceName: "customers/1234567890/campaignCriteria/1234567890~2" }] } } : guardrailResponder(call)));
    const args = ["add", "--level", "CAMPAIGN", "--target", "1234567890", "--keyword", "PHRASE:free shipping", "--keyword", "BROAD:cheap"];
    const proposal = out(await negativeKeywordsCommand(args, ctx));
    expect(proposal["status"]).toBe("PROPOSED");
    expect(mutateCalls(calls, "campaignCriteria:mutate")[0]?.body).toEqual({
      operations: [
        { create: { campaign: "customers/1234567890/campaigns/1234567890", negative: true, keyword: { text: "free shipping", matchType: "PHRASE" } } },
        { create: { campaign: "customers/1234567890/campaigns/1234567890", negative: true, keyword: { text: "cheap", matchType: "BROAD" } } },
      ],
      validateOnly: true,
    });
    const fields = rows(proposal["change_items"]).map((r) => r["field"]);
    expect(fields).toEqual(expect.arrayContaining(["Keywords", "Warning: Single-Word BROAD Negative", "Warning: Positive Keyword Conflicts"]));
    const conflict = rows(proposal["change_items"]).find((r) => r["field"] === "Warning: Positive Keyword Conflicts");
    expect(String(conflict?.["value"])).toContain("[PHRASE] 'free shipping' blocks 1 active positive keyword(s): [PHRASE] 'free shipping deals' in AG");
    expect(queries(calls).some((q) => q.includes("FROM ad_group_criterion WHERE campaign.id IN (1234567890)"))).toBe(true);
    expect(helpOf(proposal)).toContain("--confirm --checksum");

    const checksum = checksumOf(proposal);
    const committed = out(await negativeKeywordsCommand([...args, "--confirm", "--checksum", checksum], ctx));
    expect(committed["status"]).toBe("COMMITTED");
    expect(committed["negative_keywords"]).toMatchObject({ count: 2, ids: ["1234567890~1", "1234567890~2"] });
    expect(mutateCalls(calls, "campaignCriteria:mutate")[1]?.body).toMatchObject({ validateOnly: false });
    // commit re-runs nothing extra for CAMPAIGN but must verify the checksum on changed params
    await expect(negativeKeywordsCommand([...args, "--keyword", "EXACT:other", "--confirm", "--checksum", checksum], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("add (SHARED_SET): verifies the set accepts keywords, discloses blast radius, and re-verifies before commit", async () => {
    const wrongType = contextFor((call) => {
      if (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM shared_set")) return { stream: [{ results: [{ sharedSet: { id: "555", name: "Placements", type: "NEGATIVE_PLACEMENTS" } }] }] };
      return undefined;
    });
    await expect(negativeKeywordsCommand(["add", "--level", "SHARED_SET", "--target", "555", "--keyword", "EXACT:x"], wrongType.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("does not accept negative keywords") });
    expect(mutateCalls(wrongType.calls)).toHaveLength(0);

    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/sharedCriteria/555~9" }] } } : guardrailResponder(call)));
    const args = ["add", "--level", "shared-set", "--target", "555", "--keywords", '[{"text":"cheap","matchType":"BROAD"}]'];
    const proposal = out(await negativeKeywordsCommand(args, ctx));
    const mutate = mutateCalls(calls, "sharedCriteria:mutate")[0];
    expect(mutate?.path).toBe("customers/1234567890/sharedCriteria:mutate");
    expect(mutate?.body).toEqual({ operations: [{ create: { sharedSet: "customers/1234567890/sharedSets/555", keyword: { text: "cheap", matchType: "BROAD" } } }], validateOnly: true });
    const items = rows(proposal["change_items"]);
    expect(items.find((r) => r["field"] === "Shared Set Name")?.["value"]).toBe("Competitors");
    expect(String(items.find((r) => r["field"] === "Scope Blast Radius (Affected ENABLED Campaigns)")?.["value"])).toBe("1 ENABLED campaign(s) (out of 2 total attached): Enabled One (1)");
    const committed = out(await negativeKeywordsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["status"]).toBe("COMMITTED");
    // re-verification before commit: shared_set looked up again
    expect(queries(calls).filter((q) => q.includes("FROM shared_set")).length).toBeGreaterThanOrEqual(2);
    await expect(negativeKeywordsCommand(["add", "--level", "SHARED_SET", "--target", "abc", "--keyword", "EXACT:x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(negativeKeywordsCommand(["add", "--level", "CAMPAIGN", "--target", "1", "--keyword", "EXACT:x", "--remove", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("remove: verifies targets are negative keywords (fail-closed), enriches the proposal, and commits", async () => {
    const positive = contextFor((call) =>
      call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM campaign_criterion")
        ? { stream: [{ results: [{ campaignCriterion: { resourceName: "customers/1234567890/campaignCriteria/1234567890~789", negative: false, type: "KEYWORD" } }] }] }
        : undefined,
    );
    await expect(negativeKeywordsCommand(["remove", "--level", "CAMPAIGN", "--target", "1234567890", "--remove", "789"], positive.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("Refusing to remove") });
    expect(mutateCalls(positive.calls)).toHaveLength(0);

    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/campaignCriteria/1234567890~789" }] } } : guardrailResponder(call)));
    const args = ["remove", "--level", "CAMPAIGN", "--target", "1234567890", "--remove", "789"];
    const proposal = out(await negativeKeywordsCommand(args, ctx));
    expect(mutateCalls(calls, "campaignCriteria:mutate")[0]?.body).toEqual({ operations: [{ remove: "customers/1234567890/campaignCriteria/1234567890~789" }], validateOnly: true });
    expect(rows(proposal["change_items"]).find((r) => r["field"] === "Negative Keywords Being Removed")?.["value"]).toBe("[EXACT] 'old term' (789)");
    const committed = out(await negativeKeywordsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["negative_keywords"]).toMatchObject({ removed_count: 1, ids: ["1234567890~789"] });

    const byName = contextFor((call) => (call.kind === "request" ? { body: { results: [] } } : guardrailResponder(call)));
    const named = out(await negativeKeywordsCommand(["remove", "--level", "SHARED_SET", "--resource-names", "customers/1234567890/sharedCriteria/555~789"], byName.ctx));
    expect(named["status"]).toBe("PROPOSED");
    expect(mutateCalls(byName.calls, "sharedCriteria:mutate")[0]?.body).toMatchObject({ operations: [{ remove: "customers/1234567890/sharedCriteria/555~789" }] });
    expect(rows(named["change_items"]).some((r) => String(r["field"]).includes("Blast Radius"))).toBe(true);
    await expect(negativeKeywordsCommand(["remove", "--level", "SHARED_SET", "--resource-names", "customers/9/sharedCriteria/555~789"], byName.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(negativeKeywordsCommand(["remove", "--level", "CAMPAIGN", "--remove", "1", "--resource-names", "x"], byName.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(negativeKeywordsCommand(["remove", "--level", "CAMPAIGN", "--remove", "1"], byName.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(negativeKeywordsCommand(["frobnicate"], byName.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
