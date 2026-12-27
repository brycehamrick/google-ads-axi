/**
 * Output helpers shared by commands: the --json escape hatch and definitive
 * empty states (AXI principles 1 and 5).
 */

import { compactDeep } from "./coerce.js";

/** Mirrors axi-sdk-js's renderable contract: TOON object or passthrough string. */
export type AxiRenderable = string | Record<string, unknown>;

export function renderResult(output: Record<string, unknown>, json: boolean): AxiRenderable {
  const clean = compactDeep(output);
  if (json) {
    return JSON.stringify(clean, null, 2);
  }
  return clean;
}

/** Build the definitive empty-state marker for a list command. */
export function emptyState(emptyMessage: string): { result: string } {
  return { result: emptyMessage };
}
