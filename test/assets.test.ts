import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assetsCommand, ASSET_TYPES } from "../src/commands/assets.js";
import { contextFor, firstQuery, helpOf, mutateCalls, out, rows } from "./helpers.js";

const checksumOf = (value: unknown): string => String(out(value)["checksum"]);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "gads-assets-"));
  writeFileSync(join(dir, "pixel.png"), PNG);
  writeFileSync(join(dir, "b64.txt"), PNG.toString("base64"));
  writeFileSync(join(dir, "clip.mp4"), Buffer.alloc(1024, 1));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("assets", () => {
  it("lists and gets assets", async () => {
    const { ctx, calls } = contextFor((call) =>
      call.kind === "stream"
        ? { stream: [{ results: [{ asset: { id: "1", name: "Logo", type: "IMAGE", status: "ENABLED", source: "ADVERTISER", resourceName: "customers/1234567890/assets/1", imageAsset: { mimeType: "IMAGE_PNG", fileSize: "68" } } }], fieldMask: "" }] }
        : undefined,
    );
    const list = out(await assetsCommand(["list", "--type", "image", "--limit", "5"], ctx));
    expect(firstQuery(calls)).toContain("asset.type = 'IMAGE'");
    expect(rows(list["assets"])[0]).toMatchObject({ id: 1, type: "IMAGE" });
    expect(helpOf(list)).toContain("assets get 1");
    const got = out(await assetsCommand(["get", "1"], ctx));
    expect(got["asset"]).toMatchObject({ "asset.id": 1, "asset.image_asset.mime_type": "IMAGE_PNG" });
    expect(helpOf(got)).toContain("assets mutate");
    await expect(assetsCommand(["list", "--type", "PICTURE"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["get", "abc"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(String(await assetsCommand([], ctx))).toContain("assets list");
  });

  it("create TEXT / SITELINK / STRUCTURED_SNIPPET / YOUTUBE_VIDEO: typed flags, validation, checksum-bound commit", async () => {
    const { ctx, calls } = contextFor((call) => (call.path === "customers/1234567890/assets:mutate" ? { body: { results: [{ resourceName: "customers/1234567890/assets/77" }] } } : undefined));
    const proposal = out(await assetsCommand(["create", "--type", "TEXT", "--name", "Headline", "--text", "Shop now", "--final-urls", "https://example.com"], ctx));
    expect(proposal["status"]).toBe("PROPOSED");
    expect(mutateCalls(calls, "assets:mutate")[0]?.body).toEqual({ operations: [{ create: { name: "Headline", finalUrls: ["https://example.com"], textAsset: { text: "Shop now" } } }], validateOnly: true });
    expect(rows(proposal["change_items"])).toEqual(expect.arrayContaining([expect.objectContaining({ field: "Text", value: "Shop now" }), expect.objectContaining({ field: "Final URLs", value: '["https://example.com"]' })]));
    const committed = out(await assetsCommand(["create", "--type", "TEXT", "--name", "Headline", "--text", "Shop now", "--final-urls", "https://example.com", "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["asset"]).toEqual({ id: "77", resource_name: "customers/1234567890/assets/77" });
    expect(String(committed["message"])).toContain("Successfully created asset");

    const { ctx: ctx2, calls: calls2 } = contextFor();
    await assetsCommand(["create", "--type", "SITELINK", "--name", "Store", "--sitelink-link-text", "Stores", "--sitelink-description1", "Nearby", "--final-urls", "https://example.com/a,https://example.com/b"], ctx2);
    expect(mutateCalls(calls2, "assets:mutate")[0]?.body).toMatchObject({ operations: [{ create: { sitelinkAsset: { linkText: "Stores", description1: "Nearby" }, finalUrls: ["https://example.com/a", "https://example.com/b"] } }] });
    await assetsCommand(["create", "--type", "STRUCTURED_SNIPPET", "--structured-snippet-header", "brands", "--structured-snippet-values", "A,B", "--tracking-url-template", "{lpurl}?x=1", "--url-custom-parameter", "k=v", "--url-custom-parameter", "k2=v2"], ctx2);
    expect(mutateCalls(calls2, "assets:mutate")[1]?.body).toMatchObject({ operations: [{ create: { structuredSnippetAsset: { header: "BRANDS", values: ["A", "B"] }, trackingUrlTemplate: "{lpurl}?x=1", urlCustomParameters: [{ key: "k", value: "v" }, { key: "k2", value: "v2" }] } }] });
    await assetsCommand(["create", "--type", "youtube-video", "--youtube-video-id", "dQw4w9WgXcQ"], ctx2);
    expect(mutateCalls(calls2, "assets:mutate")[2]?.body).toMatchObject({ operations: [{ create: { youtubeVideoAsset: { youtubeVideoId: "dQw4w9WgXcQ" } } }] });
    await expect(assetsCommand(["create", "--type", "YOUTUBE_VIDEO", "--youtube-video-id", "tooshort"], ctx2)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "CALLOUT"], ctx2)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "SITELINK", "--sitelink-link-text", "x"], ctx2)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "LEAD_FORM", "--name", "x"], ctx2)).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("--extra") });
    await assetsCommand(["create", "--type", "LEAD_FORM", "--name", "Signup", "--extra", '{"leadFormAsset":{"headline":"Sign up"}}'], ctx2);
    expect(mutateCalls(calls2, "assets:mutate")[3]?.body).toMatchObject({ operations: [{ create: { name: "Signup", leadFormAsset: { headline: "Sign up" } } }] });
    expect(Object.keys(ASSET_TYPES)).toHaveLength(30);
  });

  it("create IMAGE from a file or base64 data, binding the bytes into the checksum", async () => {
    const { ctx, calls } = contextFor();
    const fromFile = out(await assetsCommand(["create", "--type", "IMAGE", "--name", "Pixel", "--image-file", join(dir, "pixel.png")], ctx));
    const op = (mutateCalls(calls, "assets:mutate")[0]?.body as { operations: Array<{ create: Record<string, unknown> }> }).operations[0]?.create ?? {};
    expect(op["imageAsset"]).toEqual({ data: PNG.toString("base64"), mimeType: "IMAGE_PNG" });
    expect(rows(fromFile["change_items"]).find((r) => r["field"] === "Image Size (bytes)")?.["value"]).toBe(String(PNG.length));
    const fromData = out(await assetsCommand(["create", "--type", "IMAGE", "--name", "Pixel", "--image-data", "@" + join(dir, "b64.txt"), "--image-mime", "image_png"], ctx));
    expect(rows(fromData["change_items"]).find((r) => r["field"] === "Image Size (bytes)")?.["value"]).toBe(String(PNG.length));
    await expect(assetsCommand(["create", "--type", "IMAGE", "--image-data", PNG.toString("base64")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "IMAGE", "--image-data", PNG.toString("base64"), "--image-mime", "IMAGE_WEBP"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "IMAGE", "--image-file", join(dir, "missing.png")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    writeFileSync(join(dir, "clip.txt"), "x");
    await expect(assetsCommand(["create", "--type", "IMAGE", "--image-file", join(dir, "clip.txt")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["create", "--type", "IMAGE", "--image-file", join(dir, "pixel.png"), "--image-data", "aaaa", "--image-mime", "IMAGE_PNG"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("upload-video: validates the file, binds size + mtime into the checksum, runs the resumable upload, and can wait", async () => {
    const states = [{ youTubeVideoUpload: { resourceName: "customers/1234567890/youTubeVideoUploads/5", videoId: "", state: "PENDING" } }, { youTubeVideoUpload: { resourceName: "customers/1234567890/youTubeVideoUploads/5", videoId: "abc123def45", state: "PROCESSED" } }];
    const { ctx, calls } = contextFor((call) => {
      if (call.kind === "upload") return { body: { resourceName: "customers/1234567890/youTubeVideoUploads/5" } };
      if (call.kind === "stream" && String((call.body as Record<string, unknown>)["query"]).includes("you_tube_video_upload")) return { stream: [{ results: [states.shift() ?? states[0]] }] };
      return undefined;
    });
    const args = ["upload-video", "--title", "Demo", "--description", "A demo", "--file", join(dir, "clip.mp4")];
    const proposal = out(await assetsCommand(args, ctx));
    expect(proposal["status"]).toBe("PROPOSED");
    expect(calls).toHaveLength(0); // no server-side validation for uploads (MCP parity)
    expect(rows(proposal["change_items"])).toEqual(expect.arrayContaining([expect.objectContaining({ field: "Video Size (bytes)", value: "1024" }), expect.objectContaining({ field: "Video Privacy", value: "UNLISTED" })]));
    const committed = out(await assetsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx));
    expect(committed["status"]).toBe("COMMITTED");
    const upload = calls.find((c) => c.kind === "upload");
    expect(upload?.path).toBe("resumable/upload/v26/customers/1234567890/youTubeVideoUploads:create");
    expect(upload?.body).toEqual({ youTubeVideoUpload: { videoTitle: "Demo", videoDescription: "A demo", videoPrivacy: "UNLISTED" } });
    expect(upload?.file).toEqual({ path: join(dir, "clip.mp4"), size: 1024, contentType: "video/mp4" });
    expect(committed["youtube_video_upload"]).toMatchObject({ id: "5" });
    expect(helpOf(committed)).toContain("you_tube_video_upload");

    // Changed file => different checksum => refused.
    writeFileSync(join(dir, "clip.mp4"), Buffer.alloc(2048, 2));
    await expect(assetsCommand([...args, "--confirm", "--checksum", checksumOf(proposal)], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    writeFileSync(join(dir, "clip.mp4"), Buffer.alloc(1024, 1));

    const waited = out(await assetsCommand([...args, "--privacy", "PRIVATE", "--channel", "UC123", "--wait", "--wait-seconds", "10", "--confirm", "--checksum", "later"], ctx).catch((error: unknown) => error));
    expect(waited).toMatchObject({ code: "VALIDATION_ERROR" }); // checksum mismatch comes first
    await expect(assetsCommand(["upload-video", "--title", "T", "--description", "D", "--file", join(dir, "pixel.png")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["upload-video", "--title", "T", "--description", "D", "--file", join(dir, "nope.mp4"), "--privacy", "HIDDEN"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["upload-video", "--title", "x".repeat(101), "--description", "D", "--file", join(dir, "clip.mp4")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(assetsCommand(["upload_video", "--title", "T", "--file", join(dir, "clip.mp4")], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(mutateCalls(calls)).toHaveLength(0);
  });

  it("falls through to the generic engine for mutate", async () => {
    const { ctx, calls } = contextFor();
    await assetsCommand(["mutate", "--operations", '[{"remove":"customers/1234567890/assets/1"}]', "--confirm"], ctx);
    expect(mutateCalls(calls, "assets:mutate")).toHaveLength(1);
  });
});
