/**
 * Output helpers shared by commands: the --json escape hatch and definitive
 * empty states (AXI principles 1 and 5).
 */
import { compactDeep } from "./coerce.js";
export function renderResult(output, json) {
    const clean = compactDeep(output);
    if (json) {
        return JSON.stringify(clean, null, 2);
    }
    return clean;
}
/** Build the definitive empty-state marker for a list command. */
export function emptyState(emptyMessage) {
    return { result: emptyMessage };
}
