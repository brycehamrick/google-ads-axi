export function asRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : undefined;
}
export function asRecords(value) {
    return Array.isArray(value)
        ? value.filter((item) => typeof item === "object" && item !== null && !Array.isArray(item))
        : [];
}
