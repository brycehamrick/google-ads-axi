/**
 * Narrowing helpers shared by every command. Google Ads REST payloads are
 * proto3 JSON and flow through these so unknown shapes degrade to omitted
 * fields instead of crashes.
 */
export function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);
}
export function asRecord(value) {
    return isRecord(value) ? value : undefined;
}
export function asString(value) {
    return typeof value === "string" && value.length > 0 ? value : undefined;
}
/** int64 fields arrive as strings over REST; both spellings become numbers. */
export function asNumber(value) {
    if (typeof value === "number" && Number.isFinite(value))
        return value;
    if (typeof value === "string" && /^-?\d+$/.test(value)) {
        const n = Number(value);
        return Number.isSafeInteger(n) ? n : undefined;
    }
    return undefined;
}
export function asBoolean(value) {
    return typeof value === "boolean" ? value : undefined;
}
export function asStringArray(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter((item) => typeof item === "string" && item.length > 0);
}
export function asRecordArray(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter((row) => isRecord(row));
}
/** Drop undefined values from a record so TOON output stays clean. */
export function compact(record) {
    const out = {};
    for (const [key, value] of Object.entries(record)) {
        if (value !== undefined)
            out[key] = value;
    }
    return out;
}
/**
 * Recursively drop undefined object members (arrays keep their length). The
 * SDK renders `undefined` as `null`, which misrepresents an omitted optional
 * field as an explicit null, so this runs at the output boundary.
 */
export function compactDeep(value) {
    if (Array.isArray(value))
        return value.map((item) => compactDeep(item));
    if (isRecord(value)) {
        const out = {};
        for (const [key, inner] of Object.entries(value)) {
            if (inner !== undefined)
                out[key] = compactDeep(inner);
        }
        return out;
    }
    return value;
}
/** Build list rows with a stable key set so TOON keeps the tabular form. */
export function stableRows(rows) {
    const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    if (keys.length === 0)
        return rows;
    const stable = rows.map((row) => {
        const out = {};
        for (const key of keys) {
            const value = row[key];
            out[key] = value === undefined ? null : value;
        }
        return out;
    });
    // Drop columns that are null in every row.
    const allNull = keys.filter((key) => stable.every((row) => row[key] === null));
    if (allNull.length === 0)
        return stable;
    return stable.map((row) => {
        const out = {};
        for (const [key, value] of Object.entries(row)) {
            if (!allNull.includes(key))
                out[key] = value;
        }
        return out;
    });
}
