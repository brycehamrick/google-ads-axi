import { AxiError } from "axi-sdk-js";
import { computeChecksum, requireChecksum } from "./checksum.js";
export function formatReadable(value) {
    if (value === undefined || value === null)
        return "";
    if (typeof value === "object")
        return JSON.stringify(value);
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "string")
        return String(value);
    return String(value);
}
const VALUE_LIMIT = 200;
function clip(text, full) {
    if (full || text.length <= VALUE_LIMIT)
        return text;
    return `${text.slice(0, VALUE_LIMIT - 1)}\u2026`;
}
export function changeItem(operation, entity, key, field, value, original, full = false) {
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
export function buildChangeItems(operation, entity, key, fields, full = false) {
    const items = [];
    for (const [field, value] of Object.entries(fields)) {
        if (value === undefined || value === null || value === "")
            continue;
        items.push(changeItem(operation, entity, key, field, value, undefined, full));
    }
    return items;
}
const PROPOSE_MESSAGE = "Validation succeeded. Nothing has been committed. Show the change_items to the user, and after explicit approval rerun the exact same command with --confirm --checksum <checksum>.";
export async function proposeAndConfirm(opts) {
    const expected = computeChecksum(opts.customerId, opts.payload);
    const command = `${opts.commandPath} --confirm --checksum ${expected}`;
    const extra = opts.help ?? [];
    if (!opts.confirm) {
        if (opts.validate !== undefined) {
            try {
                await opts.validate();
            }
            catch (error) {
                if (error instanceof AxiError)
                    throw error;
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
