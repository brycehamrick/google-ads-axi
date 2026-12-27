import { AxiError } from "axi-sdk-js";
import { requireAuth } from "../lib/auth.js";
import { cleanCustomerId } from "../lib/ids.js";
import type { CommandContext } from "../context.js";

export interface ResolvedCustomer {
  id: string;
  source: "flag" | "env" | "auto";
}

/**
 * Resolve the customer (account) id for a call: --customer flag, else
 * GOOGLE_ADS_CUSTOMER_ID, else the single account the credentials can access.
 * With several accessible accounts the command stops and lists them.
 */
export async function resolveCustomer(ctx: CommandContext, flagValue: string | undefined, commandPath: string): Promise<ResolvedCustomer> {
  if (flagValue !== undefined) {
    const id = cleanCustomerId(flagValue);
    if (id.length === 0) {
      throw new AxiError(`${commandPath}: --customer must be a customer id (digits, hyphens allowed), got: ${flagValue}`, "VALIDATION_ERROR", [
        `List accounts with \`google-ads-axi customers list\``,
      ]);
    }
    return { id, source: "flag" };
  }
  if (ctx.config.customerId !== undefined) {
    return { id: ctx.config.customerId, source: "env" };
  }
  const accessible = await listAccessibleCustomers(ctx, commandPath);
  if (accessible.length === 1) {
    return { id: accessible[0] ?? "", source: "auto" };
  }
  if (accessible.length === 0) {
    throw new AxiError(`${commandPath}: no Google Ads accounts are accessible with these credentials`, "NOT_FOUND", [
      "Add the service account's email (or user) to an account in the Google Ads UI: Tools > Access and security",
      "https://developers.google.com/google-ads/api/docs/oauth/service-accounts",
    ]);
  }
  const shown = accessible.slice(0, 10).join(", ");
  throw new AxiError(`${commandPath}: ${accessible.length} accounts are accessible; pass --customer <id> (or set GOOGLE_ADS_CUSTOMER_ID)`, "VALIDATION_ERROR", [
    `Accessible ids: ${shown}${accessible.length > 10 ? ` (+${accessible.length - 10} more)` : ""}`,
    `Run \`google-ads-axi customers list\` for all of them`,
  ]);
}

/** Customer ids directly accessible to the credentials (memoized per process). */
export function listAccessibleCustomers(ctx: CommandContext, commandPath = "google-ads-axi customers list"): Promise<string[]> {
  requireAuth(ctx, commandPath);
  ctx.accessibleCustomers ??= ctx.client
    .request("GET", "customers:listAccessibleCustomers", undefined, { commandPath, timeoutMs: 15_000 })
    .then((response) => {
      const names = Array.isArray((response.body as Record<string, unknown> | null)?.["resourceNames"])
        ? ((response.body as Record<string, unknown>)["resourceNames"] as unknown[])
        : [];
      return names
        .filter((name): name is string => typeof name === "string")
        .map((name) => cleanCustomerId(name))
        .filter((id) => id.length > 0);
    })
    .catch((error: unknown) => {
      ctx.accessibleCustomers = undefined;
      throw error;
    });
  return ctx.accessibleCustomers;
}
