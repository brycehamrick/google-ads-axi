import { AxiError } from "axi-sdk-js";
import { cleanCustomerId } from "../lib/ids.js";
import { optionalInt, stringOf, type FlagDefinition, type FlagValues } from "../lib/args.js";
import type { CallOptions } from "../api/client.js";
import type { CommandContext } from "../context.js";
import { resolveCustomer } from "./customer.js";

/**
 * Flag sets shared by every networked command, plus helpers that turn parsed
 * flags into a customer id and call options.
 */

export const AUTH_FLAGS: Record<string, FlagDefinition> = {
  customer: { type: "string" },
  "login-customer-id": { type: "string" },
  "linked-customer-id": { type: "string" },
};

export const OUTPUT_FLAGS: Record<string, FlagDefinition> = {
  json: { type: "boolean" },
  full: { type: "boolean" },
};

export const COMMON_FLAGS: Record<string, FlagDefinition> = {
  ...AUTH_FLAGS,
  ...OUTPUT_FLAGS,
  timeout: { type: "string" },
};

export const CONFIRM_FLAG: Record<string, FlagDefinition> = {
  confirm: { type: "boolean" },
  checksum: { type: "string" },
};

export const CONFIRM_HELP_LINES = [
  "  --confirm                commit the change (without it: validate / propose only)",
  "  --checksum <hex>         checksum from the proposal; required together with --confirm",
];

/** Validate an optional customer-id style flag (digits after cleaning). */
export function customerIdFlag(values: FlagValues, name: string, commandPath: string): string | undefined {
  const raw = stringOf(values, name);
  if (raw === undefined) return undefined;
  const cleaned = cleanCustomerId(raw);
  if (cleaned.length === 0) {
    throw new AxiError(`${commandPath}: --${name} must be a customer id (digits, hyphens allowed), got: ${raw}`, "VALIDATION_ERROR");
  }
  return cleaned;
}

export interface ViewOptions {
  json: boolean;
  full: boolean;
  timeoutMs: number;
  loginCustomerId?: string;
  linkedCustomerId?: string;
}

/** The call-shaping subset of ViewOptions (headers and timeout). */
export type CallView = Pick<ViewOptions, "timeoutMs" | "loginCustomerId" | "linkedCustomerId">;

export function viewOptions(values: FlagValues, ctx: CommandContext, commandPath: string): ViewOptions {
  const seconds = optionalInt(values, "timeout", { min: 1, max: 600 });
  return {
    json: values["json"] === true,
    full: values["full"] === true,
    timeoutMs: seconds === undefined ? ctx.config.timeoutMs : seconds * 1000,
    loginCustomerId: customerIdFlag(values, "login-customer-id", commandPath),
    linkedCustomerId: customerIdFlag(values, "linked-customer-id", commandPath),
  };
}

export function callOptions(view: CallView, commandPath: string): CallOptions {
  return {
    commandPath,
    timeoutMs: view.timeoutMs,
    ...(view.loginCustomerId !== undefined ? { loginCustomerId: view.loginCustomerId } : {}),
    ...(view.linkedCustomerId !== undefined ? { linkedCustomerId: view.linkedCustomerId } : {}),
  };
}

export async function customerFrom(values: FlagValues, ctx: CommandContext, commandPath: string): Promise<ResolvedCustomerLike> {
  return resolveCustomer(ctx, stringOf(values, "customer"), commandPath);
}

export interface ResolvedCustomerLike {
  id: string;
  source: "flag" | "env" | "auto";
}

/** `--customer <id>` rendered for help lines: the flag when known, else a placeholder. */
export function customerHint(customer: ResolvedCustomerLike): string {
  return customer.source === "auto" ? "<customer-id>" : customer.id;
}
