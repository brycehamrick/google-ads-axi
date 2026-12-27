import { describe, expect, it } from "vitest";
import { sharedSetsCommand } from "../src/commands/shared-sets.js";
import { contextFor, helpOf, mutateCalls, out, queries, rows } from "./helpers.js";

const checksumOf = (value: unknown): string => String(out(value)["checksum"]);

function responder(type = "NEGATIVE_KEYWORDS", extra: { referenceCount?: number; accountAttached?: boolean } = {}) {
  return (call: { kind: string; path: string; body: unknown }): unknown => {
    if (call.kind !== "stream") return undefined;
    const q = String((call.body as Record<string, unknown>)["query"]);
    const one = (row: Record<string, unknown>) => [{ results: [row], fieldMask: "" }];
    if (q.includes("FROM shared_set WHERE shared_set.id")) return { stream: one({ sharedSet: { id: "555", name: "Competitors", type, status: "ENABLED", memberCount: 3, referenceCount: extra.referenceCount ?? 1 } }) };
    if (q.includes("FROM campaign_shared_set")) return { stream: one({ campaign: { id: "7", name: "Live", status: "ENABLED" } }) };
    if (q.includes("FROM campaign WHERE campaign.id IN")) return { stream: one({ campaign: { id: "7", name: "Live", status: "ENABLED" } }) };
    if (q.includes("FROM customer_negative_criterion")) return { stream: extra.accountAttached ? one({ customerNegativeCriterion: { resourceName: "customers/1234567890/customerNegativeCriteria/1", negativeKeywordList: { sharedSet: "customers/1234567890/sharedSets/555" }, placementList: { sharedSet: "customers/1234567890/sharedSets/555" } } }) : [{ results: [] }] };
    if (q.includes("FROM shared_criterion")) return { stream: one({ sharedCriterion: { keyword: { text: "cheap", matchType: "BROAD" } } }) };
    if (q.includes("FROM ad_group_criterion")) return { stream: one({ adGroupCriterion: { keyword: { text: "cheap shoes", matchType: "BROAD" } }, adGroup: { id: "1", name: "AG" } }) };
    if (q.includes("FROM campaign WHERE campaign.status")) return { stream: one({ campaign: { id: "7", name: "Live", status: "ENABLED" } }) };
    return { stream: [{ results: [] }] };
  };
}

describe("shared-sets", () => {
  it("lists negative shared sets only", async () => {
    const { ctx, calls } = contextFor((call) => (call.kind === "stream" ? { stream: [{ results: [{ sharedSet: { id: "555", name: "Competitors", type: "NEGATIVE_KEYWORDS", status: "ENABLED", memberCount: 3, referenceCount: 1 } }], fieldMask: "" }] } : undefined));
    const result = out(await sharedSetsCommand(["list"], ctx));
    expect(queries(calls)[0]).toContain("shared_set.type IN ('NEGATIVE_KEYWORDS', 'NEGATIVE_PLACEMENTS', 'ACCOUNT_LEVEL_NEGATIVE_KEYWORDS')");
    expect(rows(result["shared_sets"])[0]).toMatchObject({ id: 555, name: "Competitors", members: 3, campaign_links: 1 });
    expect(helpOf(result)).toContain("shared-sets attach 555");
    await expect(sharedSetsCommand(["list", "--type", "POSITIVE"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await sharedSetsCommand([], ctx))).toContain("shared-sets list");
    await expect(sharedSetsCommand(["explode"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("creates a set (validateOnly, 0 campaigns blast radius) and commits with the checksum", async () => {
    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/sharedSets/900" }] } } : undefined));
    const args = ["create", "--name", "  Competitors  ", "--type", "negative_keywords"];
    const proposal = out(await sharedSetsCommand(args, ctx));
    expect(proposal["status"]).toBe("PROPOSED");
    expect(mutateCalls(calls, "sharedSets:mutate")[0]?.body).toEqual({ operations: [{ create: { name: "Competitors", type: "NEGATIVE_KEYWORDS" } }], validateOnly: true });
    expect(rows(proposal["change_items"]).find((r) => r["field"] === "Scope Blast Radius (Affected ENABLED Campaigns)")?.["value"]).toContain("0 ENABLED campaigns");
    const committed = out(await sharedSetsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["shared_set"]).toMatchObject({ id: "900", type: "NEGATIVE_KEYWORDS" });
    await expect(sharedSetsCommand(["create", "--name", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(sharedSetsCommand(["create", "--name", "x", "--type", "NEGATIVE_KEYWORDS", "555"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(sharedSetsCommand(["create", "--name", "x", "--type", "NEGATIVE_KEYWORDS", "--campaigns", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("renames and removes with blast radius + in-use warning, refuses wrong flags", async () => {
    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/sharedSets/555" }] } } : responder("NEGATIVE_KEYWORDS", { referenceCount: 2 })(call)));
    const rename = out(await sharedSetsCommand(["rename", "555", "--name", "New name"], ctx));
    expect(mutateCalls(calls, "sharedSets:mutate")[0]?.body).toEqual({ operations: [{ update: { resourceName: "customers/1234567890/sharedSets/555", name: "New name" }, updateMask: "name" }], validateOnly: true });
    expect(rows(rename["change_items"]).find((r) => r["field"] === "Name")).toMatchObject({ value: "New name", original_value: "Competitors" });
    const remove = out(await sharedSetsCommand(["remove", "555"], ctx));
    expect(rows(remove["change_items"]).some((r) => r["field"] === "Warning: Shared Set In Use")).toBe(true);
    expect(String(rows(remove["change_items"]).find((r) => String(r["field"]).startsWith("Scope Blast Radius"))?.["value"])).toBe("1 ENABLED campaign(s): Live (7)");
    await expect(sharedSetsCommand(["rename", "555", "--name", "x", "--type", "NEGATIVE_KEYWORDS"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(sharedSetsCommand(["remove", "555", "--name", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(sharedSetsCommand(["rename"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("attach / detach campaigns with per-target blast radius and conflict check; account-level ops route to customerNegativeCriteria", async () => {
    const { ctx, calls } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/campaignSharedSets/7~555" }] } } : responder("NEGATIVE_KEYWORDS")(call)));
    const attach = out(await sharedSetsCommand(["attach", "555", "--campaigns", "7,8"], ctx));
    expect(mutateCalls(calls, "campaignSharedSets:mutate")[0]?.body).toMatchObject({
      operations: [
        { create: { campaign: "customers/1234567890/campaigns/7", sharedSet: "customers/1234567890/sharedSets/555" } },
        { create: { campaign: "customers/1234567890/campaigns/8", sharedSet: "customers/1234567890/sharedSets/555" } },
      ],
      validateOnly: true,
    });
    expect(rows(attach["change_items"]).some((r) => r["field"] === "Warning: Positive Keyword Conflicts")).toBe(true);
    expect(rows(attach["change_items"]).some((r) => String(r["field"]).startsWith("Scope Blast Radius") && String(r["value"]).includes("target campaigns"))).toBe(true);
    const detach = out(await sharedSetsCommand(["detach", "555", "--campaigns", "7"], ctx));
    expect(mutateCalls(calls, "campaignSharedSets:mutate")[1]?.body).toMatchObject({ operations: [{ remove: "customers/1234567890/campaignSharedSets/7~555" }] });
    expect(detach["status"]).toBe("PROPOSED");
    await expect(sharedSetsCommand(["attach", "555"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(sharedSetsCommand(["attach", "555", "--campaigns", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const acct = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/customerNegativeCriteria/3" }] } } : responder("ACCOUNT_LEVEL_NEGATIVE_KEYWORDS", { accountAttached: true })(call)));
    const attachAcct = out(await sharedSetsCommand(["attach-account", "555"], acct.ctx));
    expect(mutateCalls(acct.calls, "customerNegativeCriteria:mutate")[0]?.body).toMatchObject({ operations: [{ create: { negativeKeywordList: { sharedSet: "customers/1234567890/sharedSets/555" } } }], validateOnly: true });
    expect(rows(attachAcct["change_items"]).some((r) => String(r["field"]).startsWith("Scope Blast Radius") && String(r["value"]).startsWith("Account-wide"))).toBe(true);
    const detachAcct = out(await sharedSetsCommand(["detach-account", "555"], acct.ctx));
    expect(mutateCalls(acct.calls, "customerNegativeCriteria:mutate")[1]?.body).toMatchObject({ operations: [{ remove: "customers/1234567890/customerNegativeCriteria/1" }] });
    expect(detachAcct["status"]).toBe("PROPOSED");
  });

  it("refuses attach-level mismatches and unknown / non-negative sets before mutating", async () => {
    const accountLevel = contextFor((call) => (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM shared_set") ? { stream: [{ results: [{ sharedSet: { id: "555", name: "AL", type: "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS" } }] }] } : undefined));
    await expect(sharedSetsCommand(["attach", "555", "--campaigns", "1"], accountLevel.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("Use `attach-account`") });
    expect(mutateCalls(accountLevel.calls)).toHaveLength(0);
    const campaignLevel = contextFor((call) => (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM shared_set") ? { stream: [{ results: [{ sharedSet: { id: "555", name: "K", type: "NEGATIVE_KEYWORDS" } }] }] } : undefined));
    await expect(sharedSetsCommand(["attach-account", "555"], campaignLevel.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("Use `attach") });
    const positive = contextFor((call) => (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM shared_set") ? { stream: [{ results: [{ sharedSet: { id: "555", name: "K", type: "POSITIVE_KEYWORDS" } }] }] } : undefined));
    await expect(sharedSetsCommand(["remove", "555"], positive.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("Refusing to remove") });
    const missing = contextFor((call) => (call.kind === "stream" ? { stream: [{ results: [] }] } : undefined));
    await expect(sharedSetsCommand(["remove", "555"], missing.ctx)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(sharedSetsCommand(["detach-account", "555"], contextFor((call) => (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("FROM shared_set") ? { stream: [{ results: [{ sharedSet: { id: "555", name: "AL", type: "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS" } }] }] } : undefined)).ctx)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("commits attach with the matching checksum and refuses read-only", async () => {
    const { ctx } = contextFor((call) => (call.kind === "request" ? { body: { results: [{ resourceName: "customers/1234567890/campaignSharedSets/7~555" }] } } : responder()(call)));
    const args = ["attach", "555", "--campaigns", "7"];
    const proposal = out(await sharedSetsCommand(args, ctx));
    const committed = out(await sharedSetsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["status"]).toBe("COMMITTED");
    expect(committed["links"]).toMatchObject({ count: 1 });
    const ro = contextFor(undefined, { readOnly: true });
    await expect(sharedSetsCommand([...args, "--confirm", "--checksum", "0".repeat(64)], ro.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("GOOGLE_ADS_READ_ONLY") });
  });
});
