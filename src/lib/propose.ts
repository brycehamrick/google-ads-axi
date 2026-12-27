import { AxiError } from "axi-sdk-js";
import { computeChecksum, requireChecksum } from "./checksum.js";
import type { AxiRenderable } from "./output.js";

/**
 * The MCP's two-phase propose-and-confirm workflow for curated mutations.
 *
 * 1. Propose (no --confirm): optional `validate` (API validateOnly dry run plus
 *    guardrail checks), then return human-readable change_items and a checksum
 *    bound to the customer id and exact parameters. Nothing is committed.
 * 2. Confirm (--confirm --checksum <from step 1>): the checksum is verified in
 *    constant time BEFORE `commit` runs, so the parameters are provably the
 *    ones that validated.
 */

export interface ChangeItem {
  operation: string;
  entity: string;
  key: string;
  field: string;
  value: string;
  original_value: string;
}

export function formatReadable(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "string") return String(value);
  return String(value);
}

const VALUE_LIMIT = 200;

function clip(text: string, full: boolean): string {
  if (full || text.length <= VALUE_LIMIT) return text;
  return `${text.slice(0, VALUE_LIMIT - 1)}\u2026`;
}

export function changeItem(operation: string, entity: string, key: string, field: string, value: unknown, original?: unknown, full = false): ChangeItem {
  return {
    operation,
    entity,
    key,
    field,
    value: clip(formatReadable(value), full),
    original_value: clip(formatReadable(original), full),
  };
}

/** One item per non-empty field, in insertion order. */
export function buildChangeItems(operation: string, entity: string, key: string, fields: Record<string, unknown>, full = false): ChangeItem[] {
  const items: ChangeItem[] = [];
  for (const [field, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === "") continue;
    items.push(changeItem(operation, entity, key, field, value, undefined, full));
  }
  return items;
}

export interface ProposalOptions {
  commandPath: string;
  customerId: string;
  /** Human-readable action for help text, e.g. "create asset". */
  action: string;
  confirm: boolean;
  checksum?: string;
  /** Exact parameters; the checksum is computed over this. */
  payload: Record<string, unknown>;
  /** Base change items; `validate` may append warnings in place. */
  items: ChangeItem[];
  /** Dry run + guardrails. Runs only for proposals. */
  validate?: () => Promise<void>;
  /** Commit. Runs only after the checksum verified. */
  commit: () => Promise<Record<string, unknown>>;
  /** Extra help lines appended to both outcomes. */
  help?: string[];
  full?: boolean;
}

const PROPOSE_MESSAGE =
  "Validation succeeded. Nothing has been committed. Show the change_items to the user, and after explicit approval rerun the exact same command with --confirm --checksum <checksum>.";

export async function proposeAndConfirm(opts: ProposalOptions): Promise<AxiRenderable> {
  const expected = computeChecksum(opts.customerId, opts.payload);
  const command = `${opts.commandPath} --confirm --checksum ${expected}`;
  const extra = opts.help ?? [];

  if (!opts.confirm) {
    if (opts.validate !== undefined) {
      try {
        await opts.validate();
      } catch (error) {
        if (error instanceof AxiError) throw error;
        const message = error instanceof Error ? error.message : String(error);
        throw new AxiError(`Failed to ${opts.action}: ${message}`, "API_ERROR", [`Run \`${opts.commandPath} --help\` for usage`]);
      }
    }
    return {
      status: "PROPOSED",
      customer_id: opts.customerId,
      checksum: expected,
      change_items: opts.items,
      message: PROPOSE_MESSAGE,
      help: [`Apply: \`${command}\``, ...extra],
    };
  }

  requireChecksum(opts.customerId, opts.checksum, expected, opts.commandPath);
  const result = await opts.commit();
  return {
    status: "COMMITTED",
    customer_id: opts.customerId,
    ...result,
    help: extra,
  };
}
