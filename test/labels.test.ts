import { describe, expect, it } from "vitest";
import { labelsCommand } from "../src/commands/labels.js";
import { computeChecksum } from "../src/lib/checksum.js";
import { contextFor, helpOf, mutateCalls, out, rows } from "./helpers.js";

const checksumOf = (value: unknown): string => String(out(value)["checksum"]);

describe("labels", () => {
  it("lists labels and suggests attach / rename", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [{ results: [{ label: { id: "456", name: "Q1", status: "ENABLED", textLabel: { backgroundColor: "#1A73E8", description: "Spring" } } }], fieldMask: "label.id,label.name,label.status,label.text_label.background_color,label.text_label.description" }] }
        : undefined,
    );
    const result = out(await labelsCommand(["list", "--name-contains", "q1"], ctx));
    expect(calls[0]?.body).toMatchObject({ query: expect.stringContaining("label.name CONTAINS IGNORE CASE 'q1'") });
    expect(result["count"]).toBe(1);
    expect(rows(result["labels"])[0]).toMatchObject({ id: 456, name: "Q1", color: "#1A73E8" });
    expect(helpOf(result)).toContain("labels attach --type CAMPAIGN");
    await expect(labelsCommand(["list", "--status", "BLUE"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("create: proposes (validateOnly) with a checksum, commits only with the matching checksum", async () => {
    const { ctx, calls } = contextFor((call) => (call.path === "customers/1234567890/labels:mutate" ? { body: { results: [{ resourceName: "customers/1234567890/labels/789" }] } } : undefined));
    const proposal = out(await labelsCommand(["create", "--name", "Q2", "--background-color", "#FF0000", "--description", "d"], ctx));
    expect(proposal["status"]).toBe("PROPOSED");
    expect(proposal["change_items"]).toEqual([
      { operation: "CREATE", entity: "Label", key: "Q2", field: "Name", value: "Q2", original_value: "" },
      { operation: "CREATE", entity: "Label", key: "Q2", field: "Background Color", value: "#FF0000", original_value: "" },
      { operation: "CREATE", entity: "Label", key: "Q2", field: "Description", value: "d", original_value: "" },
    ]);
    expect(mutateCalls(calls)[0]?.body).toEqual({ operations: [{ create: { name: "Q2", textLabel: { backgroundColor: "#FF0000", description: "d" } } }], validateOnly: true });
    const checksum = checksumOf(proposal);
    expect(checksum).toBe(computeChecksum("1234567890", { tool: "manage_labels", operation: "CREATE", name: "Q2", background_color: "#FF0000", description: "d", label_id: undefined }));

    await expect(labelsCommand(["create", "--name", "Q2", "--background-color", "#FF0000", "--description", "d", "--confirm"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["create", "--name", "Q2", "--background-color", "#FF0000", "--description", "CHANGED", "--confirm", "--checksum", checksum], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("mismatched") });
    expect(mutateCalls(calls)).toHaveLength(1);

    const committed = out(await labelsCommand(["create", "--name", "Q2", "--background-color", "#FF0000", "--description", "d", "--confirm", "--checksum", checksum], ctx));
    expect(committed["status"]).toBe("COMMITTED");
    expect(committed["label"]).toEqual({ id: "789", resource_name: "customers/1234567890/labels/789" });
    expect(mutateCalls(calls)[1]?.body).toMatchObject({ validateOnly: false });
    expect(String(committed["message"])).toContain("Successfully created label");
  });

  it("validates flags before any network call", async () => {
    const { ctx, calls } = contextFor();
    await expect(labelsCommand(["create"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["create", "--name", "x", "--background-color", "red"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["update"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["update", "12"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["remove", "12", "--name", "x"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["attach"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["attach", "--type", "CAMPAIGN", "--resource", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["attach", "--type", "AD_GROUP_CRITERION", "--resource", "abc", "--label", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(labelsCommand(["detach", "--association", "customers/1/campaigns/1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(calls).toHaveLength(0);
  });

  it("update builds an update mask and remove targets the resource name", async () => {
    const { ctx, calls } = contextFor();
    const upd = out(await labelsCommand(["update", "456", "--name", "New", "--description", "D"], ctx));
    expect(mutateCalls(calls)[0]?.body).toEqual({ operations: [{ update: { resourceName: "customers/1234567890/labels/456", name: "New", textLabel: { description: "D" } }, updateMask: "name,text_label.description" }], validateOnly: true });
    expect(upd["change_items"]).toEqual(expect.arrayContaining([expect.objectContaining({ field: "Name", value: "New" }), expect.objectContaining({ field: "Label ID", value: "456" })]));
    await labelsCommand(["remove", "456"], ctx);
    expect(mutateCalls(calls)[1]?.body).toEqual({ operations: [{ remove: "customers/1234567890/labels/456" }], validateOnly: true });
    const read = contextFor(undefined, { readOnly: true });
    await expect(labelsCommand(["remove", "456", "--confirm", "--checksum", "0".repeat(64)], read.ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("GOOGLE_ADS_READ_ONLY") });
  });

  it("attach / detach build the association resource names per type", async () => {
    const { ctx, calls } = contextFor();
    await labelsCommand(["attach", "--type", "CAMPAIGN", "--resource", "1234567890", "--label", "456"], ctx);
    expect(mutateCalls(calls, "campaignLabels:mutate")[0]?.body).toEqual({ operations: [{ create: { campaign: "customers/1234567890/campaigns/1234567890", label: "customers/1234567890/labels/456" } }], validateOnly: true });
    await labelsCommand(["attach", "--type", "customer", "--label", "456"], ctx);
    expect(mutateCalls(calls, "customerLabels:mutate")[0]?.body).toMatchObject({ operations: [{ create: { customer: "customers/1234567890", label: "customers/1234567890/labels/456" } }] });
    await labelsCommand(["attach", "--type", "AD_GROUP_CRITERION", "--resource", "456~789", "--label", "456"], ctx);
    expect(mutateCalls(calls, "adGroupCriterionLabels:mutate")[0]?.body).toMatchObject({ operations: [{ create: { adGroupCriterion: "customers/1234567890/adGroupCriteria/456~789" } }] });
    await labelsCommand(["detach", "--type", "AD_GROUP", "--resource", "456", "--label", "456"], ctx);
    expect(mutateCalls(calls, "adGroupLabels:mutate")[0]?.body).toEqual({ operations: [{ remove: "customers/1234567890/adGroupLabels/456~456" }], validateOnly: true });
    await labelsCommand(["detach", "--association", "customers/1234567890/campaignLabels/1234567890~456"], ctx);
    expect(mutateCalls(calls, "campaignLabels:mutate")[1]?.body).toMatchObject({ operations: [{ remove: "customers/1234567890/campaignLabels/1234567890~456" }] });
    await expect(labelsCommand(["detach", "--association", "customers/9/campaignLabels/1~2"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await labelsCommand([], ctx))).toContain("labels attach");
    expect(String(await labelsCommand(["mutate", "--help"], ctx))).toContain("google-ads-axi labels mutate -");
    expect(String(await labelsCommand(["--help"], ctx))).toContain("labels attach");
  });
});
