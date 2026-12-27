import { AxiError } from "axi-sdk-js";
import type { AxiRenderable } from "../lib/output.js";
import { renderResult } from "../lib/output.js";
import { forbidExtraPositionals, parseJsonFlag, parseFlags, requireConfirm, requirePositional, splitPairs, type FlagDefinition } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { clean, truncateDeep } from "../lib/present.js";
import { API_VERSION } from "../api/catalog.js";
import { COMMON_FLAGS, callOptions, viewOptions } from "../engine/flags.js";
import type { CommandContext } from "../context.js";

export const API_HELP = `google-ads-axi api - raw Google Ads REST escape hatch

usage:
  api get <path> [--query k=v,k2=v2]
  api post|patch|delete <path> [--body <json>] [--query k=v]     (requires --confirm; refused under GOOGLE_ADS_READ_ONLY)

<path> is relative to https://googleads.googleapis.com/${API_VERSION}, e.g.
customers/1234567890/campaignBudgets:mutate. Prefer a dedicated command when one
exists (\`google-ads-axi resources\`); use this for endpoints or request shapes
the CLI does not model yet. Developer token and login-customer-id headers are
sent automatically.

examples:
  google-ads-axi api get customers/1234567890/paymentsAccounts
  google-ads-axi api post customers/1234567890/campaignBudgets:mutate --body '{"operations":[{"create":{"name":"Q3","amountMicros":5000000}}]}' --confirm`;

const GET_FLAGS: Record<string, FlagDefinition> = { ...COMMON_FLAGS, query: { type: "string" } };
const WRITE_FLAGS: Record<string, FlagDefinition> = { ...COMMON_FLAGS, body: { type: "string" }, query: { type: "string" }, confirm: { type: "boolean" } };
const METHODS = ["get", "post", "patch", "delete"] as const;

export async function apiCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const method = METHODS.find((m) => m === args[0]);
  if (method === undefined) return API_HELP;
  const commandPath = `google-ads-axi api ${method}`;
  const { values, positionals } = parseFlags(args.slice(1), commandPath, method === "get" ? GET_FLAGS : WRITE_FLAGS);
  const path = requirePositional(positionals, 0, "path", commandPath);
  forbidExtraPositionals(positionals, 1, commandPath);
  const view = viewOptions(values, ctx, commandPath);
  requireAuth(ctx, commandPath);

  const cleanPath = path.replace(/^\/+/, "").replace(new RegExp(`^${API_VERSION}/`), "");
  if (cleanPath.length === 0 || !/^[a-zA-Z0-9/_{}.%~:\-]+$/.test(cleanPath) || cleanPath.includes("..")) {
    throw new AxiError(`${commandPath}: path must be relative to the ${API_VERSION} base (letters, digits, /, -, _, ., :, ~), got: ${path}`, "VALIDATION_ERROR", [
      `Example: customers/<id>/campaignBudgets:mutate`,
    ]);
  }
  const query: Record<string, string> = {};
  for (const pair of splitPairs(values["query"])) {
    const eq = pair.indexOf("=");
    if (eq <= 0) throw new AxiError(`${commandPath}: --query entries must be key=value, got: ${pair}`, "VALIDATION_ERROR");
    query[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
  }

  let body: unknown;
  if (method !== "get") {
    body = parseJsonFlag(values, "body");
    if (method !== "delete" && body === undefined) throw new AxiError(`${commandPath} api ${method} requires --body <json>`, "VALIDATION_ERROR");
    const preview = `${method.toUpperCase()} /${API_VERSION}/${cleanPath}${body !== undefined ? ` with ${JSON.stringify(body).slice(0, 160)}` : ""}`;
    requireWrite(ctx, commandPath, preview);
    requireConfirm(values, commandPath, preview);
  }

  const response = await ctx.client.request(method === "get" ? "GET" : method === "post" ? "POST" : method === "patch" ? "PATCH" : "DELETE", cleanPath, body, callOptions(view, commandPath));
  const out: Record<string, unknown> = {
    request: `${method.toUpperCase()} /${API_VERSION}/${cleanPath}`,
    status: response.status,
    response: response.body === null || response.body === undefined ? { result: "empty response" } : view.json ? response.body : truncateDeep(clean(response.body), 300, !view.full).value,
  };
  out["help"] = ["Prefer a dedicated command when one exists (`google-ads-axi resources`)", `Reference: https://developers.google.com/google-ads/api/rest/reference/rest/${API_VERSION}`];
  return renderResult(out, view.json);
}
