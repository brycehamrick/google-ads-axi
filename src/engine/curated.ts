import type { AxiRenderable } from "../lib/output.js";
import type { CommandContext } from "../context.js";
import { resolveResource } from "./catalog.js";
import { resourceCommand } from "./dispatch.js";
import { AxiError } from "axi-sdk-js";

/**
 * Curated commands own a few subcommands and hand everything else to the
 * generic engine for their resource, so `campaigns mutate` keeps working
 * next to `campaigns list` (the gam-axi CURATED_BY_RESOURCE pattern).
 */
export async function genericFallback(args: string[], ctx: CommandContext, resourceKey: string): Promise<AxiRenderable> {
  const resource = resolveResource(resourceKey);
  if (resource === undefined) {
    throw new Error(`internal: unknown catalog resource ${resourceKey}`);
  }
  return resourceCommand(resource)(args, ctx);
}

/** True when the first arg is a verb the curated command does not own. */
export function isGenericVerb(args: string[], owned: readonly string[]): boolean {
  const first = args[0];
  if (first === undefined) return false;
  if (owned.includes(first)) return false;
  return !first.startsWith("-");
}

export function unknownSubcommand(commandPath: string, sub: string, valid: readonly string[]): AxiError {
  return new AxiError(`${commandPath}: unknown subcommand "${sub}"`, "VALIDATION_ERROR", [`Valid: ${valid.join(", ")}`, `Run \`${commandPath} --help\` for usage`]);
}
