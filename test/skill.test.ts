import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { COMMAND_NAMES } from "../src/index.js";
import { RESOURCES } from "../src/api/catalog.js";
import { RESOURCE_ALIASES, resolveResource, resolveVerb } from "../src/engine/catalog.js";

/**
 * Skill drift guard (`npm run skill:check`). `npx -y skills@latest add
 * brycehamrick/google-ads-axi --skill google-ads-axi` must discover and
 * install the skill, so these checks mirror what that CLI and the agents it
 * installs into require. A broken frontmatter is not an error there - the
 * skill is skipped and the command reports "No valid skills found".
 */
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = join(repoRoot, "skills", "google-ads-axi");
const skillPath = join(skillDir, "SKILL.md");
const raw = readFileSync(skillPath, "utf8");
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as {
  name: string;
  files?: string[];
};

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

/** Frontmatter parsed with the same YAML library the `skills` CLI uses. */
function frontmatter(): Record<string, unknown> {
  const match = FRONTMATTER.exec(raw);
  if (!match) throw new Error("skills/google-ads-axi/SKILL.md has no YAML frontmatter");
  return parse(match[1]!) as Record<string, unknown>;
}

/** The skill body without its frontmatter (the description is prose, not commands). */
const body = raw.replace(FRONTMATTER, "");

/** Every `google-ads-axi <word>` the skill body refers to. */
function commandsMentioned(): string[] {
  return [...body.matchAll(/google-ads-axi ([a-zA-Z][\w-]*)/g)].map((match) => match[1]!);
}

/** Every `google-ads-axi <resource> <verb>` pair, as written in the body. */
function verbPairsMentioned(): Array<[string, string]> {
  return [...body.matchAll(/google-ads-axi ([a-zA-Z][\w-]*) ([a-zA-Z][\w-]*)/g)].map((match) => [match[1]!, match[2]!] as [string, string]);
}

/** Curated-owned resources take curated subcommands (list / get / create ...), not catalog verbs, in position two. */
const CURATED_OWNED = new Set(["customers", "campaigns", "assets", "labels", "googleAdsFields"]);

describe("skills/google-ads-axi/SKILL.md", () => {
  it("has frontmatter that parses, with a name and description", () => {
    // An unquoted `word: value` inside description is a YAML parse error.
    let data: Record<string, unknown> | undefined;
    expect(() => {
      data = frontmatter();
    }).not.toThrow();
    expect(data!["name"]).toBe("google-ads-axi");
    expect(typeof data!["description"]).toBe("string");
    // The description must stay one quoted line so the colon and dashes in it cannot be read as YAML structure.
    const line = raw.split(/\r?\n/).find((l) => l.startsWith("description:"));
    expect(line).toMatch(/^description: ".*"$/);
  });

  it("is named after the package and its directory, as a valid skill slug", () => {
    const name = frontmatter()["name"];
    expect(name).toBe(pkg.name);
    expect(name).toBe(basename(skillDir));
    expect(String(name)).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(String(name).length).toBeLessThanOrEqual(64);
  });

  it("has a trigger-shaped description on one line within the 1024-character limit", () => {
    const description = String(frontmatter()["description"]);
    expect(description).toMatch(/^Use google-ads-axi for .+ - instead of /);
    expect(description).not.toMatch(/[\r\n]/);
    expect(description.length).toBeLessThanOrEqual(1024);
  });

  it("ships in the npm package", () => {
    const shipped = (pkg.files ?? []).some((entry) => entry === "skills" || skillPath.startsWith(join(repoRoot, entry)));
    expect(shipped).toBe(true);
  });

  it("is the only skill, found under skills/ - no root SKILL.md to shadow it", () => {
    // The `skills` CLI returns a root SKILL.md immediately and never scans
    // skills/, and it auto-selects only when exactly one skill is found.
    expect(existsSync(join(repoRoot, "SKILL.md"))).toBe(false);
    const skills = readdirSync(join(repoRoot, "skills"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .filter((entry) => existsSync(join(repoRoot, "skills", entry.name, "SKILL.md")))
      .map((entry) => entry.name);
    expect(skills).toEqual(["google-ads-axi"]);
  });

  it("mentions every registered command (curated commands and aliases)", () => {
    const mentioned = new Set(commandsMentioned());
    expect(COMMAND_NAMES.length).toBeGreaterThan(0);
    const missing = COMMAND_NAMES.filter((command) => !mentioned.has(command));
    expect(missing).toEqual([]);
  });

  it("refers only to commands or catalog resources that still exist", () => {
    const known = new Set<string>([...COMMAND_NAMES, ...RESOURCES.map((r) => r.r), ...Object.keys(RESOURCE_ALIASES)]);
    const stale = [...new Set(commandsMentioned())].filter((command) => !known.has(command));
    expect(stale).toEqual([]);
  });

  it("pairs every generic resource with a verb the catalog actually has", () => {
    // Curated-owned resources take curated subcommands in position two; everything else is `<resource> <verb>`.
    const bogus = verbPairsMentioned()
      .filter(([word]) => !CURATED_OWNED.has(word) && !COMMAND_NAMES.includes(word))
      .map(([word, verb]) => [resolveResource(word), verb] as const)
      .filter(([resource]) => resource !== undefined)
      .filter(([resource, verb]) => resolveVerb(resource!, verb) === undefined)
      .map(([resource, verb]) => `${resource!.r} ${verb}`);
    expect(bogus).toEqual([]);
  });

  it("documents the auth contract, safety gates, and the on-demand invocation", () => {
    for (const required of [
      "GOOGLE_APPLICATION_CREDENTIALS",
      "GOOGLE_ADS_DEVELOPER_TOKEN",
      "GOOGLE_ADS_ACCESS_TOKEN",
      "GOOGLE_ADS_CUSTOMER_ID",
      "GOOGLE_ADS_LOGIN_CUSTOMER_ID",
      "GOOGLE_ADS_READ_ONLY",
      "--login-customer-id",
      "--confirm",
      "--checksum",
      "--dry-run",
      "npx -y google-ads-axi@latest",
      "google-ads-axi resources",
      "google-ads-axi search",
      "google-ads-axi fields",
    ]) {
      expect(raw, required).toContain(required);
    }
  });

  it("carries no credentials or real account identifiers", () => {
    expect(raw).not.toMatch(/ya29\./);
    expect(raw).not.toMatch(/AIza[0-9A-Za-z_-]{30}/);
    expect(raw).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\./);
    expect(raw).not.toMatch(/BEGIN (RSA |EC )?PRIVATE KEY/);
    expect(raw).not.toMatch(/@[a-z0-9-]+\.(iam|gserviceaccount)\.com/);
  });
});
