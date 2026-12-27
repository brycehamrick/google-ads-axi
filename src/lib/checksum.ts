import { createHash, timingSafeEqual } from "node:crypto";
import { AxiError } from "axi-sdk-js";

/**
 * Deterministic checksum binding a mutation proposal to its exact parameters,
 * ported from google-ads-mcp's propose_and_confirm module:
 *
 *   sha256( len(customer_id) || customer_id || len(ops) || Σ len(canonical(op)) || canonical(op) )
 *
 * with 8-byte big-endian length prefixes. A commit must present the checksum
 * issued by the proposal, proving the parameters are the ones that validated.
 */

function lengthPrefixed(digest: ReturnType<typeof createHash>, chunk: Buffer | string): void {
  const bytes = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
  const prefix = Buffer.alloc(8);
  prefix.writeBigUInt64BE(BigInt(bytes.length));
  digest.update(prefix);
  digest.update(bytes);
}

/** Sort object keys recursively; bytes become {__bytes_sha256__: hex} like the MCP. */
export function canonicalize(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) {
    return { __bytes_sha256__: createHash("sha256").update(value).digest("hex") };
  }
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return String(value);
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function computeChecksum(customerId: string, operations: unknown): string {
  const digest = createHash("sha256");
  lengthPrefixed(digest, String(customerId));
  const ops = Array.isArray(operations) ? operations : [operations];
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(ops.length));
  digest.update(count);
  for (const op of ops) lengthPrefixed(digest, canonicalJson(op));
  return digest.digest("hex");
}

export function checksumMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided.trim().toLowerCase(), "utf8");
  const b = Buffer.from(expected.trim().toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Validate a user-supplied checksum against the expected value. Returns an
 * error message, or undefined when valid - never throws on its own so callers
 * pick the error code (VALIDATION_ERROR for a missing/mismatched token).
 */
export function verifyChecksum(customerId: string, provided: string | undefined, expected: string): string | undefined {
  if (provided === undefined || provided.trim().length === 0) {
    return "checksum from a previous proposal (run without --confirm) is required when committing with --confirm.";
  }
  if (!checksumMatches(provided, expected)) {
    return `Invalid or mismatched checksum for customer '${customerId}' and these parameters. Run the command without --confirm to get a fresh checksum.`;
  }
  return undefined;
}

export function requireChecksum(customerId: string, provided: string | undefined, expected: string, commandPath: string): void {
  const problem = verifyChecksum(customerId, provided, expected);
  if (problem !== undefined) {
    throw new AxiError(`${commandPath}: ${problem}`, "VALIDATION_ERROR", [
      `Rerun without --confirm (and without --checksum) to validate and receive a checksum`,
      `Then rerun the exact same command adding --confirm --checksum <checksum>`,
    ]);
  }
}
