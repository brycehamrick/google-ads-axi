import type { AxiRenderable } from "../lib/output.js";
import { renderResult } from "../lib/output.js";
import { oneOf, parseFlags, type FlagDefinition } from "../lib/args.js";
import { GROUPS, RESOURCES } from "../api/catalog.js";
import { isWriteMethod } from "../engine/catalog.js";

export const RESOURCES_HELP = `google-ads-axi resources - every Google Ads REST resource this CLI covers

The catalog is generated from the API discovery document, so every resource
below accepts \`google-ads-axi <resource> <verb>\` (plus \`--help\` for verbs, request
fields, and gating). No credentials needed.

flags:
  --group <id>     only resources in one group (see the id column)
  --json           machine-readable JSON

examples:
  google-ads-axi resources
  google-ads-axi resources --group campaigns
  google-ads-axi campaignBudgets --help`;

const FLAGS: Record<string, FlagDefinition> = { group: { type: "string" }, json: { type: "boolean" } };
const GROUP_IDS = GROUPS.map(([id]) => id);

export async function resourcesCommand(args: string[]): Promise<AxiRenderable> {
  const commandPath = "google-ads-axi resources";
  const { values, positionals } = parseFlags(args, commandPath, FLAGS);
  if (positionals.length > 0) {
    return { help_text: `${commandPath}: unexpected argument ${positionals.join(" ")}\n\n${RESOURCES_HELP}` };
  }
  const group = oneOf(values, "group", GROUP_IDS as unknown as string[], "Groups: " + GROUP_IDS.join(", "));
  const json = values["json"] === true;
  const rows = RESOURCES.filter((res) => group === undefined || res.group === group).map((res) => ({
    resource: res.r,
    label: res.label,
    group: res.group,
    verbs: res.methods.length,
    writes: res.methods.filter((m) => isWriteMethod(m)).length,
  }));
  const out: Record<string, unknown> = { count: rows.length };
  if (group === undefined) {
    out["groups"] = GROUPS.map(([id, name]) => ({
      id,
      name,
      resources: RESOURCES.filter((r) => r.group === id).length,
      methods: RESOURCES.filter((r) => r.group === id).reduce((n, r) => n + r.methods.length, 0),
    }));
  }
  out["resources"] = rows;
  out["help"] = [
    "Run `google-ads-axi <resource> --help` for verbs, request fields, and gating",
    "Full method reference: https://github.com/brycehamrick/google-ads-axi/blob/main/docs/API-COVERAGE.md",
  ];
  return renderResult(out, json);
}
