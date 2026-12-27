import { installSessionStartHooks, sessionStartHookStatus, uninstallSessionStartHooks } from "axi-sdk-js";
import type { AxiRenderable } from "../lib/output.js";
import { renderResult } from "../lib/output.js";
import { oneOf, parseFlags, type FlagDefinition } from "../lib/args.js";

export const SETUP_HELP = `google-ads-axi setup - install ambient context and inspect installation

subcommands:
  setup hooks    install or repair Claude Code / Codex / OpenCode session-start hooks
  setup status   report hook installation without writing anything
  setup remove   remove google-ads-axi managed hooks, leaving unrelated entries alone

flags:
  --scope user|project   target home-directory config (default) or this repo's config

The hook injects the google-ads-axi home view (auth state, accessible accounts,
customer summary, 7-day metrics, top campaigns, command cheatsheet) as ambient
context at the start of every session, so the agent knows the tool exists before
you mention it. Set GOOGLE_ADS_CUSTOMER_ID so the dashboard skips account lookup.

examples:
  google-ads-axi setup hooks
  google-ads-axi setup hooks --scope project
  google-ads-axi setup status`;

const SETUP_FLAGS: Record<string, FlagDefinition> = { scope: { type: "string" } };
const HOOK_OPTIONS = { marker: "google-ads-axi", binaryNames: ["google-ads-axi"] };

export async function setupCommand(args: string[]): Promise<AxiRenderable> {
  const sub = args[0];
  const rest = args.slice(1);
  if (sub !== "hooks" && sub !== "status" && sub !== "remove") return { help_text: SETUP_HELP };
  const commandPath = `google-ads-axi setup ${sub}`;
  const { values } = parseFlags(rest, commandPath, SETUP_FLAGS);
  const scope = oneOf(values, "scope", ["user", "project"] as const) ?? "user";

  if (sub === "status") {
    const status = sessionStartHookStatus({ ...HOOK_OPTIONS, scope });
    return {
      hooks: {
        scope,
        claude_code: { installed: status.claude.installed, path: status.claude.path },
        codex: { installed: status.codex.installed, path: status.codex.path, user_feature_enabled: status.codex.userFeatureEnabled },
        opencode: { installed: status.opencode.installed, path: status.opencode.path },
      },
      help: ["Run `google-ads-axi setup hooks` to install or repair missing hooks", "Run `google-ads-axi setup hooks --scope project` for repo-local ambient context"],
    };
  }
  if (sub === "remove") {
    uninstallSessionStartHooks({ ...HOOK_OPTIONS, scope });
    return { hooks: { scope, removed: true }, help: ["Run `google-ads-axi setup hooks` to reinstall"] };
  }
  const messages: string[] = [];
  installSessionStartHooks({ ...HOOK_OPTIONS, scope, onError: (message) => messages.push(message) });
  const status = sessionStartHookStatus({ ...HOOK_OPTIONS, scope });
  return renderResult(
    {
      hooks: {
        scope,
        claude_code: status.claude.installed,
        codex: status.codex.installed,
        opencode: status.opencode.installed,
        ...(messages.length > 0 ? { warnings: messages } : {}),
      },
      help: ["New sessions now start with the google-ads-axi dashboard as ambient context", "Export GOOGLE_ADS_CUSTOMER_ID=<id> so the dashboard skips account lookup", "Run `google-ads-axi setup status` anytime to verify"],
    },
    false,
  );
}
