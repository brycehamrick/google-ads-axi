/**
 * Presentation helpers that turn proto3 JSON from the REST API into compact,
 * token-efficient values (AXI principles 1-3).
 *
 * REST responses emit int64 as strings, enums as names (including the
 * UNSPECIFIED / UNKNOWN defaults), empty repeated fields as `[]`, and bytes
 * as base64. Agents should not pay tokens for the empty and default noise.
 */
import { isRecord } from "./coerce.js";
import { truncateText } from "./truncate.js";
const INT64_STRING = /^-?\d{1,15}$/;
const DEFAULT_ENUMS = new Set(["UNSPECIFIED", "UNKNOWN"]);
/** "1234567890" -> 1234567890 (int64 over REST); other strings untouched. */
export function numericString(value) {
    return INT64_STRING.test(value) ? Number(value) : value;
}
/**
 * Recursively normalize a response:
 * - int64 strings to numbers, drop protobuf `@type` discriminators
 * - drop empty repeated fields / messages and UNSPECIFIED / UNKNOWN enums
 */
export function clean(value) {
    if (value === null || value === undefined)
        return null;
    if (typeof value === "string") {
        if (DEFAULT_ENUMS.has(value))
            return null;
        return numericString(value);
    }
    if (typeof value === "number" || typeof value === "boolean")
        return value;
    if (typeof value === "bigint")
        return value.toString();
    if (Array.isArray(value)) {
        const items = value.map(clean).filter((item) => item !== null && !(Array.isArray(item) && item.length === 0));
        return items;
    }
    if (value instanceof Uint8Array)
        return Buffer.from(value).toString("base64");
    if (!isRecord(value))
        return null;
    if (Object.keys(value).length === 0)
        return null;
    const out = {};
    for (const [key, inner] of Object.entries(value)) {
        if (key === "@type")
            continue;
        const cleaned = clean(inner);
        if (cleaned === null)
            continue;
        if (Array.isArray(cleaned) && cleaned.length === 0)
            continue;
        out[key] = cleaned;
    }
    return Object.keys(out).length === 0 ? null : out;
}
/** Drop empty arrays and UNSPECIFIED/UNKNOWN enums WITHOUT numeric conversion (for --json raw output of rows). */
export function stripNoise(value) {
    if (Array.isArray(value))
        return value.map(stripNoise);
    if (isRecord(value)) {
        const out = {};
        for (const [key, inner] of Object.entries(value)) {
            if (key === "@type")
                continue;
            const stripped = stripNoise(inner);
            if (stripped === null)
                continue;
            if (Array.isArray(stripped) && stripped.length === 0)
                continue;
            out[key] = stripped;
        }
        return out;
    }
    if (typeof value === "string" && DEFAULT_ENUMS.has(value))
        return null;
    return value;
}
/** Last path segment of a resource name; bare ids pass through. */
export function resourceId(name) {
    if (typeof name !== "string" || name.length === 0)
        return undefined;
    return name.includes("/") ? (name.split("/").pop() ?? name) : name;
}
/**
 * Walk a dotted path (`campaign.id`, `ad_group_criterion.keyword.text`)
 * through a nested row. camelCase paths (from fieldMask) and snake_case
 * (GAQL spelling) both resolve against the row's camelCase keys.
 */
export function getPath(row, path) {
    let node = row;
    for (const rawSegment of path.split(".")) {
        if (node === null || node === undefined)
            return undefined;
        if (Array.isArray(node)) {
            node = node.map((item) => (isRecord(item) ? getPath(item, rawSegment) : undefined));
            continue;
        }
        if (!isRecord(node))
            return undefined;
        const segment = rawSegment.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
        node = node[segment] ?? node[rawSegment];
    }
    return node;
}
/** Every leaf path (dotted, camelCase as stored) of a nested row, for rows that arrive without a fieldMask. */
export function leafPaths(node, prefix = "") {
    const paths = [];
    for (const [key, inner] of Object.entries(node)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (isRecord(inner))
            paths.push(...leafPaths(inner, path));
        else
            paths.push(path);
    }
    return paths;
}
/**
 * Flatten a GoogleAdsRow into dotted keys (`campaign.id`, `metrics.clicks`)
 * so results render as a TOON table instead of a nested object per row.
 * Key order follows the response fieldMask (the query's SELECT order); rows
 * without one fall back to their own leaf paths (snake_case spelling).
 */
export function flattenRow(row, fieldMask) {
    const out = {};
    const explicit = fieldMask !== undefined && fieldMask.length > 0;
    const paths = explicit ? fieldMask : leafPaths(row).map(snakeCasePath);
    for (const path of paths) {
        const value = getPath(row, path);
        if (value === undefined)
            continue;
        if (Array.isArray(value)) {
            if (value.length === 0)
                continue;
            out[path] = value.map((item) => (isRecord(item) ? JSON.stringify(item) : clean(item)));
            continue;
        }
        if (isRecord(value))
            continue; // intermediate message: its leaves carry the values
        const cleaned = clean(value);
        if (cleaned === null)
            continue;
        out[path] = cleaned;
    }
    return out;
}
/** campaign.resourceName -> campaign.resource_name */
export function snakeCasePath(path) {
    return path
        .split(".")
        .map((segment) => segment.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase())
        .join(".");
}
/** Truncate every long string in a record; returns the count of truncated fields. */
export function truncateDeep(value, limit, enabled) {
    let truncated = 0;
    const walk = (node) => {
        if (typeof node === "string") {
            if (!enabled || node.length <= limit)
                return node;
            truncated += 1;
            return truncateText(node, limit).value;
        }
        if (Array.isArray(node))
            return node.map(walk);
        if (isRecord(node)) {
            const out = {};
            for (const [key, inner] of Object.entries(node))
                out[key] = walk(inner);
            return out;
        }
        return node;
    };
    return { value: walk(value), truncated };
}
/** Rows with differing key sets collapse into a verbose TOON object list; this keeps the table. */
export function stableRows(rows) {
    const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    if (keys.length === 0)
        return rows;
    const filled = rows.map((row) => {
        const out = {};
        for (const key of keys)
            out[key] = row[key] === undefined ? null : row[key];
        return out;
    });
    const allNull = keys.filter((key) => filled.every((row) => row[key] === null));
    if (allNull.length === 0)
        return filled;
    return filled.map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => !allNull.includes(key))));
}
/** Pull `results[]` from a mutate-shaped payload and summarise each item. */
export function summarizeResults(payload) {
    const results = Array.isArray(payload["results"]) ? payload["results"] : undefined;
    if (results === undefined)
        return undefined;
    return results.map((item) => {
        const record = isRecord(item) ? item : {};
        const name = typeof record["resourceName"] === "string" ? record["resourceName"] : undefined;
        const row = {};
        const id = resourceId(name);
        if (id !== undefined)
            row["id"] = numericString(id);
        if (name !== undefined)
            row["resource_name"] = name;
        return row;
    });
}
