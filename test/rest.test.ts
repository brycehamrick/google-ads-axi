import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AxiError } from "axi-sdk-js";
import { RestGoogleAdsClient, type AuthLike } from "../src/api/rest.js";
import { TEST_CONFIG } from "./helpers.js";

/**
 * The real transport against a local HTTP server: headers, error mapping,
 * bounded retries, stream decoding, and the resumable upload protocol.
 */

interface Seen {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: Buffer;
}

let server: Server;
let base = "";
const seen: Seen[] = [];
let script: Array<(res: ServerResponse, req: IncomingMessage) => void> = [];

function collect(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const body = await collect(req);
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(req.headers)) headers[key] = Array.isArray(value) ? value.join(",") : (value ?? "");
    seen.push({ method: req.method ?? "", url: req.url ?? "", headers, body });
    const step = script.shift();
    if (step === undefined) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end("{}");
      return;
    }
    step(res, req);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("no address");
  base = `http://127.0.0.1:${address.port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const fakeAuth: AuthLike = { getRequestHeaders: async () => ({ Authorization: "Bearer tok123" }) };

function client(overrides: Partial<typeof TEST_CONFIG> = {}) {
  return new RestGoogleAdsClient({ ...TEST_CONFIG, secrets: ["tok123", "fake-dev-token"], ...overrides }, { apiUrl: base, apiVersion: "v26", auth: fakeAuth, sleep: async () => undefined });
}

function last(): Seen {
  const s = seen[seen.length - 1];
  if (s === undefined) throw new Error("no request seen");
  return s;
}

describe("RestGoogleAdsClient", () => {
  it("sends developer-token, login-customer-id, linked-customer-id, auth, and a user agent", async () => {
    const c = client({ loginCustomerId: "111" });
    await c.request("GET", "customers:listAccessibleCustomers", undefined, { linkedCustomerId: "222", commandPath: "x" });
    const s = last();
    expect(s.method).toBe("GET");
    expect(s.url).toBe("/v26/customers:listAccessibleCustomers");
    expect(s.headers["developer-token"]).toBe("fake-dev-token");
    expect(s.headers["login-customer-id"]).toBe("111");
    expect(s.headers["linked-customer-id"]).toBe("222");
    expect(s.headers["authorization"]).toBe("Bearer tok123");
    expect(s.headers["user-agent"]).toContain("google-ads-axi/");
    await c.request("POST", "customers/1/campaigns:mutate", { operations: [] }, { loginCustomerId: "333" });
    expect(last().headers["login-customer-id"]).toBe("333");
    expect(JSON.parse(last().body.toString())).toEqual({ operations: [] });
    expect(c.absoluteUrl("resumable/upload/v26/customers/1/youTubeVideoUploads:create")).toBe(`${base}/resumable/upload/v26/customers/1/youTubeVideoUploads:create`);
    expect(c.absoluteUrl("v26/customers:listAccessibleCustomers")).toBe(`${base}/v26/customers:listAccessibleCustomers`);
  });

  it("maps Google error envelopes with the header request id and retries 503 once", async () => {
    const c = client();
    script.push((res) => {
      res.writeHead(400, { "content-type": "application/json", "request-id": "hdr-req" });
      res.end(JSON.stringify({ error: { code: 400, status: "INVALID_ARGUMENT", message: "bad", details: [{ "@type": "x.GoogleAdsFailure", errors: [{ errorCode: { campaignError: "DUPLICATE_CAMPAIGN_NAME" }, message: "dup" }] }] } }));
    });
    await expect(c.request("POST", "customers/1/campaigns:mutate", {})).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("dup"), suggestions: expect.arrayContaining([expect.stringContaining("Google request id: hdr-req")]) });
    script.push((res) => {
      res.writeHead(503, { "content-type": "application/json", "retry-after": "0" });
      res.end("{}");
    });
    const before = seen.length;
    const ok = await c.request("GET", "customers:listAccessibleCustomers");
    expect(ok.status).toBe(200);
    expect(seen.length - before).toBe(2);
    script.push((res) => {
      res.writeHead(429);
      res.end("");
    });
    script.push((res) => {
      res.writeHead(429);
      res.end("");
    });
    await expect(c.request("GET", "customers:listAccessibleCustomers")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    script.push((res) => {
      res.writeHead(401, { "content-type": "text/html" });
      res.end("<html>nope</html>");
    });
    await expect(c.request("GET", "x")).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
    script.push((res) => {
      res.writeHead(200);
      res.end("");
    });
    expect((await c.request("GET", "x")).body).toEqual({});
  });

  it("decodes searchStream's JSON-array batches (and concatenated objects), throws on in-stream errors, and stops early", async () => {
    // Live framing (verified 2026-12): one pretty-printed JSON array of batch objects, streamed in pieces.
    const c = client();
    script.push((res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.write('[\n  {"results":[{"a":1}],"fieldMask":"a"},\n  {"results":[{"a":');
      setTimeout(() => res.end('2}]},\n  {"requestId":"r"}\n]\n'), 5);
    });
    const batches: Record<string, unknown>[] = [];
    for await (const batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) batches.push(batch);
    expect(batches).toEqual([{ results: [{ a: 1 }], fieldMask: "a" }, { results: [{ a: 2 }] }, { requestId: "r" }]);
    expect(last().method).toBe("POST");
    expect(JSON.parse(last().body.toString())).toEqual({ query: "q" });

    // The whole array in one chunk (small responses) still yields every batch.
    script.push((res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify([{ results: [{ a: 1 }] }, { results: [{ a: 2 }] }, { requestId: "r2" }]));
    });
    const single: Record<string, unknown>[] = [];
    for await (const batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) single.push(batch);
    expect(single).toHaveLength(3);

    // Concatenated objects without a wrapper are accepted too.
    script.push((res) => {
      res.writeHead(200);
      res.write('{"results":[{"a":1}]}');
      setTimeout(() => res.end('{"results":[{"a":2}]}'), 5);
    });
    const concat: Record<string, unknown>[] = [];
    for await (const batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) concat.push(batch);
    expect(concat).toHaveLength(2);

    script.push((res) => {
      res.writeHead(200);
      res.end('[{"results":[]},{"error":{"code":400,"status":"INVALID_ARGUMENT","message":"mid"}}]');
    });
    await expect(async () => {
      for await (const _batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) void _batch;
    }).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("mid") });

    script.push((res) => {
      res.writeHead(200);
      res.write('[{"results":[{"a":1}]},');
      setTimeout(() => res.end('{"results":[{"a":2}]}]'), 5);
    });
    let count = 0;
    for await (const _batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) {
      count += 1;
      break;
    }
    expect(count).toBe(1);
    script.push((res) => {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { code: 403, status: "PERMISSION_DENIED", message: "no" } }));
    });
    await expect(async () => {
      for await (const _batch of c.stream("customers/1/googleAds:searchStream", { query: "q" })) void _batch;
    }).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
  });

  it("runs the resumable upload protocol and refuses foreign session hosts", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gads-up-"));
    const file = join(dir, "clip.mp4");
    writeFileSync(file, Buffer.alloc(2048, 7));
    try {
      const c = client();
      script.push((res) => {
        res.writeHead(200, { location: `${base}/resumable/upload/v26/upload/xyz?upload_id=1` });
        res.end();
      });
      script.push((res) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ resourceName: "customers/1/youTubeVideoUploads/9" }));
      });
      const response = await c.upload("resumable/upload/v26/customers/1/youTubeVideoUploads:create", { youTubeVideoUpload: { videoTitle: "T" } }, { path: file, size: 2048, contentType: "video/mp4" });
      expect(response.body).toEqual({ resourceName: "customers/1/youTubeVideoUploads/9" });
      const initiate = seen[seen.length - 2];
      const put = last();
      expect(initiate?.method).toBe("POST");
      expect(initiate?.headers["x-upload-content-type"]).toBe("video/mp4");
      expect(initiate?.headers["x-upload-content-length"]).toBe("2048");
      expect(JSON.parse(initiate?.body.toString() ?? "{}")).toEqual({ youTubeVideoUpload: { videoTitle: "T" } });
      expect(put.method).toBe("PUT");
      expect(put.url).toBe("/resumable/upload/v26/upload/xyz?upload_id=1");
      expect(put.headers["content-length"]).toBe("2048");
      expect(put.body.length).toBe(2048);
      expect(put.headers["authorization"]).toBe("Bearer tok123");

      script.push((res) => {
        res.writeHead(200, { location: "https://evil.example.com/upload" });
        res.end();
      });
      await expect(c.upload("resumable/upload/v26/customers/1/youTubeVideoUploads:create", {}, { path: file, size: 1, contentType: "video/mp4" })).rejects.toMatchObject({ code: "VALIDATION_ERROR", message: expect.stringContaining("evil.example.com") });

      script.push((res) => {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { code: 400, status: "INVALID_ARGUMENT", message: "too big" } }));
      });
      await expect(c.upload("resumable/upload/v26/customers/1/youTubeVideoUploads:create", {}, { path: file, size: 2048, contentType: "video/mp4" })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

      script.push((res) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ resourceName: "customers/1/youTubeVideoUploads/inline" }));
      });
      const inline = await c.upload("resumable/upload/v26/customers/1/youTubeVideoUploads:create", {}, { path: file, size: 1, contentType: "video/mp4" });
      expect(inline.body).toMatchObject({ resourceName: expect.stringContaining("inline") });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("unwraps the array-wrapped error envelope of searchStream and names the Cloud project access problem", async () => {
    // Live shape (2026-12): googleAds:searchStream answers a 403 as a one-element JSON array, which
    // used to collapse to "HTTP 403" and hide Google's reason.
    const envelope = {
      error: {
        code: 403,
        message: "The caller does not have permission",
        status: "PERMISSION_DENIED",
        details: [
          {
            "@type": "type.googleapis.com/google.ads.googleads.v26.errors.GoogleAdsFailure",
            errors: [{ errorCode: { authorizationError: "CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION" }, message: "The Google Cloud project is only approved for use with test accounts. To access non-test accounts, apply for Explorer, Basic or Standard access." }],
            requestId: "req-403",
          },
        ],
      },
    };
    const c = client();
    script.push((res) => {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify([envelope]));
    });
    const error = await c.stream("customers/1/googleAds:searchStream", { query: "SELECT customer.id FROM customer" }).next().then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(error).toMatchObject({ code: "AUTH_REQUIRED", message: expect.stringContaining("only approved for use with test accounts") });
    const help = (error as { suggestions: string[] }).suggestions.join("\n");
    expect(help).toContain("error_code: authorization_error.CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION");
    expect(help).toContain("console.cloud.google.com/google/ads-apis/overview");
    // The same envelope as a plain object (googleAds:search) must produce the same answer.
    script.push((res) => {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify(envelope));
    });
    const plain = await c.request("POST", "customers/1/googleAds:search", { query: "SELECT customer.id FROM customer" }).then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(plain).toMatchObject({ code: "AUTH_REQUIRED", message: expect.stringContaining("only approved for use with test accounts") });

    // Errors inside a 200 stream keep Google's own status instead of a hardcoded 400.
    script.push((res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { code: 403, status: "PERMISSION_DENIED", message: "no", details: [] } }));
    });
    const inStream = await c.stream("customers/1/googleAds:searchStream", { query: "q" }).next().then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(inStream).toMatchObject({ code: "AUTH_REQUIRED", message: expect.stringContaining("no") });
  });

  it("sends the legacy developer-token header only when one is configured", async () => {
    await client({ developerToken: undefined }).request("GET", "customers:listAccessibleCustomers");
    expect(last().headers["developer-token"]).toBeUndefined();
    expect(last().headers["authorization"]).toBe("Bearer tok123");
    await client().request("GET", "customers:listAccessibleCustomers");
    expect(last().headers["developer-token"]).toBe("fake-dev-token");
  });

  it("uses a static bearer token when configured and maps auth failures", async () => {
    const c = new RestGoogleAdsClient({ ...TEST_CONFIG, accessToken: "ya29.static", secrets: ["ya29.static"] }, { apiUrl: base, apiVersion: "v26", fetchImpl: fetch });
    await c.request("GET", "customers:listAccessibleCustomers");
    expect(last().headers["authorization"]).toBe("Bearer ya29.static");
    const failing: AuthLike = {
      getRequestHeaders: async () => {
        throw new Error("Could not load the default credentials");
      },
    };
    const before = seen.length;
    const bad = new RestGoogleAdsClient(TEST_CONFIG, { apiUrl: base, apiVersion: "v26", auth: failing });
    await expect(bad.request("GET", "x")).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
    expect(seen.length).toBe(before); // never reached the network
  });
});
