import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The shipped executable: fast version path, help discovery (including per-verb
 * help), strict exit codes, and the unauthenticated views. Runs with every Google
 * credential source removed so nothing can reach the network.
 */

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(root, "bin/google-ads-axi.js");
let scratch = "";

interface SpawnResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

const CREDENTIAL_KEYS = [
  "GOOGLE_APPLICATION_CREDENTIALS",
  "GOOGLE_ADS_ACCESS_TOKEN",
  "GOOGLE_ADS_DEVELOPER_TOKEN",
  "GOOGLE_ADS_CUSTOMER_ID",
  "GOOGLE_ADS_LOGIN_CUSTOMER_ID",
  "GOOGLE_ADS_READ_ONLY",
  "GOOGLE_ADS_API_URL",
  "GOOGLE_ADS_TIMEOUT_MS",
  "GOOGLE_ADS_CREDENTIALS",
] as const;

beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), "google-ads-axi-"));
  writeFileSync(join(scratch, "not-credentials.json"), "{}");
});
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

function ads(args: string[], env: Record<string, string | undefined> = {}): SpawnResult {
  const isolated: NodeJS.ProcessEnv = { ...process.env };
  for (const key of CREDENTIAL_KEYS) delete isolated[key];
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete isolated[key];
    else isolated[key] = value;
  }
  return spawnSync(process.execPath, [bin, ...args], { encoding: "utf8", env: isolated, timeout: 60_000 });
}

describe("google-ads-axi executable", () => {
  it("is a compliant node script", () => {
    const source = readFileSync(bin, "utf8");
    expect(source.startsWith("#!/usr/bin/env node\n")).toBe(true);
    expect(statSync(bin).mode & 0o111).toBeTruthy();
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { bin: Record<string, string>; engines: { node: string }; files: string[] };
    expect(pkg.bin["google-ads-axi"]).toBe("bin/google-ads-axi.js");
    expect(pkg.engines.node).toBe(">=22");
    for (const entry of ["bin", "dist", "skills", "README.md", "LICENSE"]) expect(pkg.files).toContain(entry);
  });

  it("answers --version through the fast path without loading the CLI", () => {
    for (const flag of ["--version", "-v", "-V"]) {
      const result = ads([flag]);
      expect(result.stdout.trim(), flag).toBe("0.1.0");
      expect(result.status, flag).toBe(0);
    }
  });

  it("prints top-level help with the curated commands, the catalog groups, and the auth contract", () => {
    const result = ads(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("google-ads-axi - Google Ads for agents");
    for (const command of ["search", "fields", "customers", "campaigns", "assets", "labels", "negative-keywords", "shared-sets", "resources", "reference", "discovery", "api", "setup"]) {
      expect(result.stdout, command).toContain(command);
    }
    expect(result.stdout).toContain("GOOGLE_APPLICATION_CREDENTIALS");
    expect(result.stdout).toContain("GOOGLE_ADS_DEVELOPER_TOKEN is optional");
    expect(result.stdout).toContain("console.cloud.google.com/google/ads-apis/overview");
    expect(result.stdout).toContain("--confirm");
    expect(result.stdout).toContain("--dry-run");
    expect(result.stdout).toContain("keywordPlans");
  });

  it("shows help for every command and discovers the same commands the skill documents", { timeout: 60_000 }, async () => {
    const { COMMAND_NAMES, COMMAND_ALIASES } = await import("../src/index.js");
    for (const command of COMMAND_NAMES) {
      const result = ads([command, "--help"]);
      // Aliases render the canonical command's help.
      expect(result.status, command).toBe(0);
      expect(result.stdout, command).toContain(`google-ads-axi ${COMMAND_ALIASES[command] ?? command} `);
      expect(result.stdout.toLowerCase(), command).toContain("examples:");
    }
  });

  it("shows per-verb help for generic verbs, with request fields and a reference link", () => {
    const mutate = ads(["campaignBudgets", "mutate", "--help"]);
    expect(mutate.status).toBe(0);
    expect(mutate.stdout).toContain("google-ads-axi campaignBudgets mutate - Creates, updates, or removes campaign budgets");
    expect(mutate.stdout).toContain("operations");
    expect(mutate.stdout).toContain("--dry-run");
    expect(mutate.stdout).toContain("reference: https://developers.google.com/google-ads/api/reference/rpc/v26/MutateCampaignBudgetsRequest");
    const curatedVerb = ads(["campaigns", "mutate", "--help"]);
    expect(curatedVerb.stdout).toContain("google-ads-axi campaigns mutate -");
    const curatedSub = ads(["campaigns", "list", "--help"]);
    expect(curatedSub.stdout).toContain("google-ads-axi campaigns - browse campaigns");
    const resource = ads(["campaignBudgets", "--help"]);
    expect(resource.stdout).toContain("google-ads-axi campaignBudgets -");
    expect(resource.stdout).toContain("examples:");
  });

  it("uses exit 2 for usage and configuration errors, exit 1 for missing credentials", () => {
    expect(ads(["frobnicate"]).status).toBe(2);
    expect(ads(["--nope"]).status).toBe(2);
    expect(ads(["campaigns", "frobnicate"]).status).toBe(2);
    expect(ads(["campaignBudgets", "frobnicate"]).status).toBe(2);
    expect(ads(["search", "--nope"]).status).toBe(2);
    expect(ads(["campaigns", "list", "--limit", "x"]).status).toBe(2);
    expect(ads(["search", "--resource", "campaign"], { GOOGLE_APPLICATION_CREDENTIALS: join(scratch, "not-credentials.json") }).status).toBe(2);

    const auth = ads(["customers", "list"]);
    expect(auth.status).toBe(1);
    expect(auth.stdout).toContain("AUTH_REQUIRED");
    expect(auth.stdout).toContain("GOOGLE_APPLICATION_CREDENTIALS");
    expect(auth.stderr).toBe("");

    const missingFile = ads(["customers", "list"], { GOOGLE_APPLICATION_CREDENTIALS: "/definitely/missing.json", GOOGLE_ADS_DEVELOPER_TOKEN: "dev" });
    expect(missingFile.status).toBe(2);
    expect(missingFile.stdout).toContain("file not found");

    const both = ads(["customers", "list"], { GOOGLE_APPLICATION_CREDENTIALS: "/definitely/missing.json", "GOOGLE_ADS_ACCESS_TOKEN": "tok" });
    expect(both.status).toBe(2);
    expect(both.stdout).toContain("not both");

    // Without a developer token the request is still attempted (tokens were sunset on 2026-09-09);
    // an unroutable API URL keeps the test off the network and proves the gate is gone.
    const noDevToken = ads(["customers", "list"], { GOOGLE_ADS_ACCESS_TOKEN: "tok", GOOGLE_ADS_API_URL: "https://127.0.0.1:9" });
    expect(noDevToken.status).toBe(1);
    expect(noDevToken.stdout).toContain("NETWORK_ERROR");
    expect(noDevToken.stdout).not.toContain("developer token");
  });

  it("renders an unauthenticated home view with setup guidance and no network", () => {
    const result = ads([]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("description:");
    expect(result.stdout).toContain("auth: none");
    expect(result.stdout).toContain("console.cloud.google.com/google/ads-apis/overview");
    expect(result.stdout).toContain("GOOGLE_APPLICATION_CREDENTIALS");
    expect(result.stdout).not.toContain("GOOGLE_ADS_DEVELOPER_TOKEN"); // sunset 2026-09-09: setup no longer asks for a token
    expect(result.stdout).toContain("setup hooks");
  });

  it("lists resources and reads documentation without credentials", () => {
    const grouped = ads(["resources", "--group", "reporting"]);
    expect(grouped.status).toBe(0);
    expect(grouped.stdout).toContain("count: 1");
    expect(grouped.stdout).toContain("googleAds");
    const json = ads(["resources", "--json"]);
    expect(JSON.parse(json.stdout)).toMatchObject({ count: 101 });
    const help = ads(["reference", "--help"]);
    expect(help.stdout).toContain("reference metrics");
  });

  it("reports hook status without writing", () => {
    const result = ads(["setup", "status"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("hooks:");
    expect(result.stdout).toContain("claude_code");
  });

  it("never prints credential material in help, home, or error output", () => {
    const canary = "ya29.CANARY-TOKEN-0123456789";
    const outputs = [
      ads(["--help"]),
      ads([]),
      ads(["customers", "list"], { GOOGLE_ADS_ACCESS_TOKEN: canary }),
      ads(["customers", "list"], { GOOGLE_ADS_DEVELOPER_TOKEN: "DEV-CANARY-0123456789" }),
      ads(["campaigns", "list", "--limit", "x"], { GOOGLE_ADS_DEVELOPER_TOKEN: "DEV-CANARY-0123456789" }),
    ];
    for (const result of outputs) {
      expect(result.stdout).not.toContain(canary);
      expect(result.stdout).not.toContain("DEV-CANARY");
      expect(result.stderr).not.toContain(canary);
    }
  });
});
