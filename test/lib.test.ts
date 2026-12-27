import { describe, expect, it } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AxiError } from "axi-sdk-js";
import {
  cleanCustomerId,
  extractId,
  resourceName,
  validateCriterionResourceNames,
  validateNumericId,
  validateNumericIdList,
  validateSharedSetName,
} from "../src/lib/ids.js";
import { buildGaql, redactGaql, validateGaql, withLimit, validateFieldNames } from "../src/lib/gaql.js";
import { canonicalJson, computeChecksum, verifyChecksum } from "../src/lib/checksum.js";
import { flattenRow, clean, getPath, stableRows } from "../src/lib/present.js";
import { buildChangeItems, proposeAndConfirm } from "../src/lib/propose.js";
import { parseReleaseFeatures, parseReleaseSummary, parseFieldDocs } from "../src/engine/reference.js";
import { JsonStreamParser } from "../src/api/rest.js";

const throws = (fn: () => unknown, code = "VALIDATION_ERROR"): AxiError => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AxiError);
    expect((error as AxiError).code).toBe(code);
    return error as AxiError;
  }
  throw new Error("expected a throw");
};

describe("lib/ids", () => {
  it("cleans customer ids and validates numeric ids", () => {
    expect(cleanCustomerId("123-456-7890")).toBe("1234567890");
    expect(cleanCustomerId(123)).toBe("123");
    expect(cleanCustomerId(undefined)).toBe("");
    expect(validateNumericId("456", "id")).toBe("456");
    expect(() => validateNumericId(true, "id")).toThrow(AxiError);
    expect(() => validateNumericId("456~789", "id")).toThrow(/without '~'/);
    expect(() => validateNumericId("", "id")).toThrow(AxiError);
    expect(validateNumericIdList(["1", "2"], "ids")).toEqual(["1", "2"]);
    expect(() => validateNumericIdList([], "ids")).toThrow(/non-empty/);
    expect(() => validateNumericIdList(["1", "1"], "ids")).toThrow(/Duplicate/);
    expect(() => validateNumericIdList(Array.from({ length: 5001 }, (_, i) => String(i)), "ids")).toThrow(/batch size/);
  });

  it("builds and parses resource names", () => {
    expect(resourceName("123", "campaigns", "456")).toBe("customers/123/campaigns/456");
    expect(extractId("customers/123/campaignCriteria/456~789")).toBe("456~789");
    expect(extractId("456")).toBe("456");
    const parsed = validateCriterionResourceNames(["customers/123/campaignCriteria/456~789"], "123", "campaignCriteria", "456");
    expect(parsed).toEqual([["customers/123/campaignCriteria/456~789", "456", "789"]]);
    expect(() => validateCriterionResourceNames(["customers/124/campaignCriteria/456~789"], "123", "campaignCriteria")).toThrow(/Invalid criterion resource name/);
    expect(() => validateCriterionResourceNames(["customers/123/campaignCriteria/457~789"], "123", "campaignCriteria", "456")).toThrow(/does not match/);
    expect(validateSharedSetName("  Competitors  ")).toBe("Competitors");
    expect(() => validateSharedSetName("x".repeat(256))).toThrow(/255 UTF-8 bytes/);
  });
});

describe("lib/gaql", () => {
  it("builds the MCP's structured query shape", () => {
    expect(buildGaql({ resource: "campaign", fields: ["campaign.id", "campaign.name"], where: ["campaign.status = 'ENABLED'"], orderBy: ["metrics.clicks DESC"], limit: 10 })).toBe(
      "SELECT campaign.id,campaign.name FROM campaign WHERE campaign.status = 'ENABLED' ORDER BY metrics.clicks DESC LIMIT 10 PARAMETERS omit_unselected_resource_names=true",
    );
    expect(buildGaql({ resource: "campaign", fields: ["campaign.id"] })).toBe("SELECT campaign.id FROM campaign PARAMETERS omit_unselected_resource_names=true");
    expect(buildGaql({ resource: "campaign", fields: ["campaign.id"], omitUnselectedResourceNames: false })).toBe("SELECT campaign.id FROM campaign");
  });

  it("adds or replaces LIMIT while keeping PARAMETERS last", () => {
    expect(withLimit("SELECT campaign.id FROM campaign", 5)).toBe("SELECT campaign.id FROM campaign LIMIT 5");
    expect(withLimit("SELECT campaign.id FROM campaign LIMIT 99", 5)).toBe("SELECT campaign.id FROM campaign LIMIT 5");
    expect(withLimit("SELECT campaign.id FROM campaign LIMIT 99 PARAMETERS omit_unselected_resource_names=true", 5)).toBe(
      "SELECT campaign.id FROM campaign LIMIT 5 PARAMETERS omit_unselected_resource_names=true",
    );
    expect(withLimit("SELECT campaign.id FROM campaign;", undefined)).toBe("SELECT campaign.id FROM campaign");
  });

  it("validates query shape locally", () => {
    expect(() => validateGaql("SELECT campaign.id FROM campaign", "c")).not.toThrow();
    expect(() => validateGaql("FROM campaign", "c")).toThrow(/start with SELECT/);
    expect(() => validateGaql("SELECT campaign.id", "c")).toThrow(/FROM/);
    expect(() => validateGaql("SELECT a FROM b; SELECT c FROM d", "c")).toThrow(/one statement/);
    throws(() => validateFieldNames(["campaign"], "c"));
    throws(() => validateFieldNames(["*.id"], "c"));
  });

  it("redacts PII-shaped literals only when sensitive fields are referenced, and emails always", () => {
    expect(redactGaql("SELECT campaign.id FROM campaign WHERE campaign.name = 'Secret'")).toBe("SELECT campaign.id FROM campaign WHERE campaign.name = 'Secret'");
    expect(redactGaql("SELECT user_list.id FROM user_list WHERE offline_user_data_job.id = 1 AND customer.email_address = 'a@b.com'")).toContain("'REDACTED'");
    expect(redactGaql("SELECT campaign.id FROM campaign WHERE campaign.name = 'a@b.com'")).toContain("***@***");
    expect(redactGaql("x".repeat(700)).length).toBeLessThan(700);
  });
});

describe("lib/checksum", () => {
  it("is deterministic, length-prefixed, and parameter-bound", () => {
    const a = computeChecksum("123", [{ tool: "x", name: "A" }]);
    const b = computeChecksum("123", [{ name: "A", tool: "x" }]);
    const c = computeChecksum("124", [{ tool: "x", name: "A" }]);
    const d = computeChecksum("123", [{ tool: "x", name: "B" }]);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).toBe(b); // key order does not matter
    expect(a).not.toBe(c);
    expect(a).not.toBe(d);
    expect(canonicalJson({ b: 1, a: { d: 2, c: [1, { z: 1, y: 2 }] } })).toBe('{"a":{"c":[1,{"y":2,"z":1}],"d":2},"b":1}');
    expect(canonicalJson({ bytes: new Uint8Array([1, 2, 3]) })).toMatch(/__bytes_sha256__/);
  });

  it("verifies in constant time with actionable errors", () => {
    const expected = computeChecksum("123", { a: 1 });
    expect(verifyChecksum("123", expected.toUpperCase(), expected)).toBeUndefined();
    expect(verifyChecksum("123", undefined, expected)).toMatch(/required/);
    expect(verifyChecksum("123", "f".repeat(64), expected)).toMatch(/mismatched/);
  });
});

describe("lib/present", () => {
  it("cleans proto JSON noise and converts int64 strings", () => {
    expect(clean({ a: "123", b: "0.5%", c: [], d: {}, e: "UNSPECIFIED", f: { g: "UNKNOWN" }, "@type": "x", h: true, i: null })).toEqual({ a: 123, b: "0.5%", h: true });
    expect(clean([{ id: "1" }, []])).toEqual([{ id: 1 }]);
  });

  it("flattens rows by SELECT paths with snake/camel tolerance and ordered keys", () => {
    const row = { campaign: { id: "123", name: "X", resourceName: "customers/1/campaigns/123" }, metrics: { clicks: "45" }, segments: { date: "2026-01-01" } };
    expect(flattenRow(row, ["campaign.id", "campaign.name", "metrics.clicks", "segments.date", "campaign.missing"])).toEqual({
      "campaign.id": 123,
      "campaign.name": "X",
      "metrics.clicks": 45,
      "segments.date": "2026-01-01",
    });
    expect(Object.keys(flattenRow(row)).length).toBeGreaterThanOrEqual(3);
    expect(getPath(row, "campaign.resourceName")).toBe("customers/1/campaigns/123");
    expect(getPath(row, "campaign.resource_name")).toBe("customers/1/campaigns/123");
  });

  it("keeps table rows stable for TOON", () => {
    expect(stableRows([{ a: 1 }, { b: 2 }, {}])).toEqual([
      { a: 1, b: null },
      { a: null, b: 2 },
      { a: null, b: null },
    ]);
    expect(stableRows([{ a: 1 }, { a: undefined }])).toEqual([{ a: 1 }, { a: null }]);
    expect(stableRows([{ a: 1, c: undefined }, { a: 2, c: undefined }])).toEqual([{ a: 1 }, { a: 2 }]);
  });
});

describe("lib/propose", () => {
  it("proposes with a checksum and never commits; commits only with the matching checksum", async () => {
    let validated = 0;
    let committed = 0;
    const base = {
      commandPath: "google-ads-axi labels create",
      customerId: "123",
      action: "create label",
      payload: { name: "A" },
      items: buildChangeItems("CREATE", "Label", "A", { Name: "A", Skip: undefined, Empty: "" }),
      validate: async () => {
        validated += 1;
      },
      commit: async () => {
        committed += 1;
        return { label: { id: "9" } };
      },
    };
    const proposal = await proposeAndConfirm({ ...base, confirm: false });
    expect(proposal).toMatchObject({ status: "PROPOSED", customer_id: "123" });
    expect(validated).toBe(1);
    expect(committed).toBe(0);
    const checksum = (proposal as Record<string, unknown>)["checksum"];
    expect(typeof checksum).toBe("string");
    expect((proposal as Record<string, unknown>)["change_items"]).toEqual([
      { operation: "CREATE", entity: "Label", key: "A", field: "Name", value: "A", original_value: "" },
    ]);
    expect(String((proposal as Record<string, unknown>)["help"])).toContain("--confirm --checksum");

    await expect(proposeAndConfirm({ ...base, confirm: true })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(committed).toBe(0);
    await expect(proposeAndConfirm({ ...base, confirm: true, checksum: "0".repeat(64) })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(committed).toBe(0);
    const result = await proposeAndConfirm({ ...base, confirm: true, checksum: checksum as string });
    expect(result).toMatchObject({ status: "COMMITTED", label: { id: "9" } });
    expect(committed).toBe(1);
    expect(validated).toBe(1);
  });

  it("surfaces validation errors as AxiErrors and wraps unknown errors", async () => {
    const base = { commandPath: "c", customerId: "1", action: "x", payload: {}, items: [], commit: async () => ({}) };
    await expect(proposeAndConfirm({ ...base, confirm: false, validate: async () => { throw new AxiError("bad", "VALIDATION_ERROR", ["h"]); } })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(proposeAndConfirm({ ...base, confirm: false, validate: async () => { throw new Error("boom"); } })).rejects.toMatchObject({ code: "API_ERROR", message: "Failed to x: boom" });
  });
});

describe("engine/reference parsers", () => {
  const metricsDoc = `[Proto definition ![x](y)](z)

## metrics.clicks

Field descriptionThe number of clicks.
Account defaults apply.
Category\`METRIC\` Data Type\`INT64\` CapabilitiesSelectable: True  
Filterable: True  
Sortable: True  
Repeated: False Selectable withThe following fields and resources can be selected with this field:

**Resources:** [ad_group](u), [campaign](v)

**Segments:** segments.ad_network_type, segments.date

## metrics.absolute_brand_lift

Field descriptionThese metrics estimate the additional brand lift directly attributable to the
ad campaign.
Category\`METRIC\` Data Type\`DOUBLE\` CapabilitiesSelectable: True  
Filterable: False  
Sortable: False  
Repeated: False Selectable withText

**Resources:** [lift_measurement_campaign](u)

**Segments:** segments.date

## Not a field
`;
  it("parses metrics / segments docs", () => {
    const docs = parseFieldDocs(metricsDoc);
    expect(docs).toHaveLength(2);
    expect(docs[0]).toMatchObject({ name: "metrics.clicks", category: "METRIC", dataType: "INT64", selectable: true, filterable: true, sortable: true, repeated: false, description: "The number of clicks. Account defaults apply.", resources: ["ad_group", "campaign"], segments: ["segments.ad_network_type", "segments.date"] });
    expect(docs[1]).toMatchObject({ name: "metrics.absolute_brand_lift", dataType: "DOUBLE", filterable: false, resources: ["lift_measurement_campaign"] });
  });

  it("parses release notes", () => {
    const text = `| Version | Release date | Breaking changes | Features and updates | Proto difference table |
|---|---|---|---|---|
| **[v26.3](u#v26-3-2026-12-09)** (Latest) | 2026-12-09 | None (minor release) | [f](u) | [d](u) |
| **[v26](u#v26-2026-10-14)** | 2026-10-14 | [v26 breaking changes](u) | [f](u) | [d](u) |

### v26.3 (2026-12-09)

| Features and updates | Type | Description |
|---|---|---|
| General |||
| Multi-party approval [docs](u) update | Updated documentation | Updated [proto](u) docs. |
| Reports |||
| Lift metrics | New enum and metrics | Added statistical outcome metrics. |

### v26.2 (2026-11-11)
| Features and updates | Type | Description |
|---|---|---|
| A | B | C |
`;
    expect(parseReleaseSummary(text)).toEqual([
      { version: "v26.3", date: "2026-12-09", breaking: "None (minor release)" },
      { version: "v26", date: "2026-10-14", breaking: "v26 breaking changes" },
    ]);
    expect(parseReleaseFeatures(text, "v26.3")).toEqual([
      { feature: "General: Multi-party approval docs update", type: "Updated documentation", description: "Updated proto docs." },
      { feature: "Reports: Lift metrics", type: "New enum and metrics", description: "Added statistical outcome metrics." },
    ]);
    expect(parseReleaseFeatures(text, "v26.2")).toEqual([{ feature: "A", type: "B", description: "C" }]);
    expect(parseReleaseFeatures(text, "v99")).toEqual([]);
  });
});

describe("api/rest JsonStreamParser", () => {
  it("handles concatenated, newline-delimited, and chunked JSON batches with strings that look like delimiters", () => {
    const parser = new JsonStreamParser();
    const wire = '{"results":[{"a":"},{"},{"b":1}],"fieldMask":"a,b"}\n{"results":[],"x":"]}{["}{"z":1}';
    const got: Record<string, unknown>[] = [];
    for (const chunk of [wire.slice(0, 7), wire.slice(7, 30), wire.slice(30, 44), wire.slice(44)]) got.push(...parser.push(chunk));
    got.push(...parser.end());
    expect(got).toHaveLength(3);
    expect(got[0]).toEqual({ results: [{ a: "},{" }, { b: 1 }], fieldMask: "a,b" });
    expect(got[1]).toEqual({ results: [], x: "]}{[" });
    expect(got[2]).toEqual({ z: 1 });
    expect(parser.buffer.length).toBeLessThan(5);
  });
});

describe("lib/env credential loading (filesystem)", () => {
  it("loads a service account key and collects secrets without echoing them", async () => {
    const { loadCredentials } = await import("../src/lib/env.js");
    const dir = mkdtempSync(join(tmpdir(), "gads-key-"));
    const path = join(dir, "sa.json");
    writeFileSync(path, JSON.stringify({ type: "service_account", client_email: "sa@p.iam.gserviceaccount.com", private_key: "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----", private_key_id: "keyid123", project_id: "proj-123" }));
    const loaded = loadCredentials(path);
    expect(loaded.type).toBe("service_account");
    expect(loaded.secrets).toEqual(expect.arrayContaining(["sa@p.iam.gserviceaccount.com", "keyid123", "proj-123"]));
    expect(() => loadCredentials(join(dir, "missing.json"))).toThrow(/not found/);
    writeFileSync(join(dir, "bad.json"), "{not json");
    expect(() => loadCredentials(join(dir, "bad.json"))).toThrow(/not valid JSON/);
    writeFileSync(join(dir, "notype.json"), JSON.stringify({ a: 1 }));
    expect(() => loadCredentials(join(dir, "notype.json"))).toThrow(/no `type` field/);
    writeFileSync(join(dir, "broken-sa.json"), JSON.stringify({ type: "service_account" }));
    expect(() => loadCredentials(join(dir, "broken-sa.json"))).toThrow(/missing client_email or private_key/);
  });
});
