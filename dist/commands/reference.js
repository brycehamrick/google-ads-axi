import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { optionalInt, parseFlags, requireString } from "../lib/args.js";
import { truncateText } from "../lib/truncate.js";
import { stableRows } from "../lib/present.js";
import { DOCS, fetchDoc } from "../api/docs.js";
import { parseFieldDocs, parseReleaseFeatures, parseReleaseSummary } from "../engine/reference.js";
export const REFERENCE_HELP = `google-ads-axi reference - Google Ads reference documentation, parsed for agents

usage:
  reference metrics [--search <text>] [--limit <n>] [--full]      every metrics.* field with type, description, compatible resources
  reference segments [--search <text>] [--limit <n>] [--full]     every segments.* field
  reference release-notes [--version <vX.Y>] [--limit <n>] [--full]   release summary table, or one release's features

These come from developers.google.com (no credentials needed). For which fields a
given resource can select, use \`google-ads-axi fields <resource>\` instead - it is
authoritative for the API version this CLI targets.

examples:
  google-ads-axi reference metrics --search conversion
  google-ads-axi reference segments --limit 40
  google-ads-axi reference release-notes
  google-ads-axi reference release-notes --version v26`;
const FLAGS = {
    search: { type: "string" },
    limit: { type: "string" },
    full: { type: "boolean" },
    json: { type: "boolean" },
    version: { type: "string" },
    timeout: { type: "string" },
};
const DESC_LIMIT = 120;
function describe(doc) {
    return new AxiError(`Google Ads documentation fetch failed: ${doc.message}`, "NETWORK_ERROR", ["Check your connection, or open the page directly in a browser", doc.url]);
}
export async function referenceCommand(args) {
    const sub = args[0];
    if (sub === undefined || sub === "help" || (sub !== "metrics" && sub !== "segments" && sub !== "release-notes"))
        return REFERENCE_HELP;
    const commandPath = `google-ads-axi reference ${sub}`;
    const { values } = parseFlags(args.slice(1), commandPath, FLAGS);
    const limit = optionalInt(values, "limit", { min: 1, max: 5000 }) ?? (sub === "release-notes" ? 12 : 500);
    const search = requireString(values, "search", commandPath)?.toLowerCase();
    const full = values["full"] === true;
    const json = values["json"] === true;
    const version = requireString(values, "version", commandPath);
    if (sub === "release-notes") {
        let text;
        try {
            text = (await fetchDoc(DOCS.releaseNotes())).text;
        }
        catch (error) {
            throw describe(error);
        }
        const releases = parseReleaseSummary(text);
        if (version !== undefined) {
            const wanted = version.toLowerCase();
            const hit = releases.find((r) => r.version.toLowerCase() === wanted);
            if (hit === undefined) {
                throw new AxiError(`${commandPath}: unknown version '${version}'`, "NOT_FOUND", [`Known releases: ${releases.slice(0, 15).map((r) => r.version).join(", ")}`]);
            }
            const features = parseReleaseFeatures(text, hit.version);
            return renderResult({
                version: hit.version,
                date: hit.date,
                breaking: hit.breaking || "none (minor release)",
                count: features.length,
                features: features.map((f) => ({ feature: f.feature, type: f.type, description: full ? f.description : truncateText(f.description, 220).value })),
                help: [`Proto differences and deprecations: https://developers.google.com/google-ads/api/docs/upgrade`, `Other releases: \`google-ads-axi reference release-notes --version <vX.Y>\``],
            }, json);
        }
        const shown = releases.slice(0, limit);
        return renderResult({
            latest: shown[0]?.version,
            count: shown.length,
            releases: shown.map((r) => ({ version: r.version, date: r.date, breaking: r.breaking || "none (minor release)" })),
            help: [`One release: \`google-ads-axi reference release-notes --version ${shown[0]?.version ?? "v26"}\``, "Full notes: https://developers.google.com/google-ads/api/docs/release-notes"],
        }, json);
    }
    let text;
    try {
        text = (await fetchDoc(DOCS[sub](version ?? "v26"))).text;
    }
    catch (error) {
        throw describe(error);
    }
    let docs = parseFieldDocs(text);
    if (search !== undefined)
        docs = docs.filter((d) => d.name.includes(search) || d.description.toLowerCase().includes(search));
    const shown = docs.slice(0, limit);
    const rows = shown.map((d) => ({ name: d.name, type: d.dataType || undefined, desc: full ? d.description : truncateText(d.description, DESC_LIMIT).value }));
    const notFilterable = shown.filter((d) => !d.filterable).map((d) => d.name);
    const notSortable = shown.filter((d) => !d.sortable).map((d) => d.name);
    const out = { count: docs.length };
    if (docs.length === 0) {
        out["result"] = `0 ${sub} matched${search ? ` "${search}"` : ""}`;
    }
    else if (json) {
        return JSON.stringify({ count: docs.length, fields: shown.map((d) => ({ ...d, description: full ? d.description : truncateText(d.description, DESC_LIMIT).value })) }, null, 2);
    }
    else {
        out[sub] = stableRows(rows);
        if (notFilterable.length > 0)
            out["not_filterable"] = notFilterable;
        if (notSortable.length > 0)
            out["not_sortable"] = notSortable;
        if (docs.length > shown.length)
            out["truncated"] = `showing ${shown.length} of ${docs.length}; raise --limit or use --search`;
    }
    const first = shown[0];
    out["help"] = [
        `Compatible resources per field: \`google-ads-axi fields get ${first?.name ?? `${sub}.x`}\``,
        `Use one: \`google-ads-axi search --resource campaign --fields campaign.id,${first?.name ?? `${sub}.x`} --where "segments.date DURING LAST_7_DAYS"\``,
        ...(search ? [] : [`Filter: rerun with --search <text>`]),
    ];
    return renderResult(out, json);
}
