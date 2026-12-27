/**
 * Narrowing helpers shared by every command. Google Ads REST payloads are
 * proto3 JSON and flow through these so unknown shapes degrade to omitted
 * fields instead of crashes.
 */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** int64 fields arrive as strings over REST; both spellings become numbers. */
export function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : undefined;
  }
  return undefined;
}

export function asBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

export function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is Record<string, unknown> => isRecord(row));
}

/** Drop undefined values from a record so TOON output stays clean. */
export function compact(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/**
 * Recursively drop undefined object members (arrays keep their length). The
 * SDK renders `undefined` as `null`, which misrepresents an omitted optional
 * field as an explicit null, so this runs at the output boundary.
 */
export function compactDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => compactDeep(item)) as unknown as T;
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) {
      if (inner !== undefined) out[key] = compactDeep(inner);
    }
    return out as unknown as T;
  }
  return value;
}

/** Build list rows with a stable key set so TOON keeps the tabular form. */
export function stableRows(rows: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  if (keys.length === 0) return rows;
  const stable = rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      const value = row[key];
      out[key] = value === undefined ? null : value;
    }
    return out;
  });
  // Drop columns that are null in every row.
  const allNull = keys.filter((key) => stable.every((row) => row[key] === null));
  if (allNull.length === 0) return stable;
  return stable.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (!allNull.includes(key)) out[key] = value;
    }
    return out;
  });
}
