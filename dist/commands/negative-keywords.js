import { readFileSync } from "node:fs";
import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { isHelpArg, optionalInt, parseFlags, requireString, splitCsv, stringList, } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { MAX_BATCH_SIZE, extractId, validateCriterionResourceNames, validateNumericId, validateNumericIdList } from "../lib/ids.js";
import { stableRows } from "../lib/present.js";
import { buildChangeItems, changeItem, proposeAndConfirm } from "../lib/propose.js";
import { COMMON_FLAGS, CONFIRM_FLAG, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { runSearch } from "../engine/search.js";
import { MAX_DISPLAY_ITEMS, fetchAccountSharedSetCriterionRn, fetchEnabledAccountCampaigns, fetchExistingCriteriaForRemove, fetchSharedSetAttachedCampaigns, fetchSharedSetInfo, fetchActivePositiveKeywords, findPositiveKeywordConflicts, formatBlastRadius, formatConflictWarnings, guardrailError, isSingleWordBroad, NEGATIVE_KEYWORD_SHARED_SET_TYPES, } from "../engine/guardrails.js";
import { asRecord, asRecords } from "../api/client.js";
export const NEGATIVE_KEYWORDS_HELP = `google-ads-axi negative-keywords - negative keywords at campaign, ad group, and shared-set level

usage:
  negative-keywords list --level CAMPAIGN|AD_GROUP|SHARED_SET [--target <id>] [--match EXACT|PHRASE|BROAD] [--text-contains <text>] [--limit <n>]
  negative-keywords add --level <lvl> --target <id> --keyword "<MATCH>:<text>" [--keyword ...] [--name-contains...]   (alias: create)
        --keyword "EXACT:free shipping"   repeatable; MATCH is EXACT, PHRASE, or BROAD
        --keywords '[{"text":"...","matchType":"EXACT"}]' | --keywords @file.json    large batches (up to ${MAX_BATCH_SIZE})
  negative-keywords remove --level <lvl> [--target <id>] --remove <criterion-id> [--remove ...]
        or --resource-names "customers/<cid>/campaignCriteria/<campaign>~<criterion>,..."

Guardrails surfaced in change_items on the proposal:
  - single-word BROAD negatives block every query containing that word (warning)
  - conflicts with active ENABLED positive keywords in the target campaign / ad group /
    campaigns attached to the shared set (warning with samples)
  - SHARED_SET blast radius: shared set name/type/member count and the ENABLED campaigns affected
  REMOVE only deletes negative keywords: targets are verified first (fail-closed).

Workflow: run without --confirm to validate and get a checksum; rerun the exact same
command with --confirm --checksum <checksum> to commit.

examples:
  google-ads-axi negative-keywords list --level CAMPAIGN --target 1234567890
  google-ads-axi negative-keywords add --level CAMPAIGN --target 1234567890 --keyword "PHRASE:free shipping" --keyword "EXACT:cheap"
  google-ads-axi negative-keywords add --level AD_GROUP --target 456 --keywords @negatives.json
  google-ads-axi negative-keywords remove --level CAMPAIGN --target 1234567890 --remove 789 --remove 790
  google-ads-axi negative-keywords remove --level SHARED_SET --resource-names customers/1234567890/sharedCriteria/555~789`;
const FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    level: { type: "string" },
    target: { type: "string" },
    keyword: { type: "string", multiple: true },
    keywords: { type: "string" },
    remove: { type: "string", multiple: true },
    "resource-names": { type: "string" },
    match: { type: "string" },
    "text-contains": { type: "string" },
    limit: { type: "string" },
};
const LEVELS = ["CAMPAIGN", "AD_GROUP", "SHARED_SET"];
const MATCH_TYPES = ["EXACT", "PHRASE", "BROAD"];
const LEVEL_CONFIGS = {
    CAMPAIGN: { collection: "campaignCriteria", parentField: "campaign", parentPrefix: "campaigns", resourcePrefix: "campaignCriteria", criterionResource: "campaign_criterion", parentResource: "campaign", entity: "Campaign Negative Keyword" },
    AD_GROUP: { collection: "adGroupCriteria", parentField: "adGroup", parentPrefix: "adGroups", resourcePrefix: "adGroupCriteria", criterionResource: "ad_group_criterion", parentResource: "ad_group", entity: "Ad Group Negative Keyword" },
    SHARED_SET: { collection: "sharedCriteria", parentField: "sharedSet", parentPrefix: "sharedSets", resourcePrefix: "sharedCriteria", criterionResource: "shared_criterion", parentResource: "shared_set", entity: "Shared Set Negative Keyword" },
};
const PREVIEW = 25;
function matchTypeOf(raw) {
    const upper = String(raw ?? "").trim().toUpperCase();
    if (MATCH_TYPES.includes(upper))
        return upper;
    throw new AxiError(`Invalid match type '${raw}'. Must be one of: EXACT, PHRASE, BROAD`, "VALIDATION_ERROR");
}
/** `--keyword "MATCH:text"` and `--keywords <json|@file>` into validated, de-duplicated specs. */
export function parseKeywordSpecs(keywordArgs, keywordsJson, commandPath) {
    const specs = [];
    for (const arg of keywordArgs) {
        const colon = arg.indexOf(":");
        if (colon <= 0) {
            throw new AxiError(`${commandPath}: --keyword must look like "MATCH:text" (e.g. "PHRASE:free shipping"), got: ${arg}`, "VALIDATION_ERROR", [`Match types: ${MATCH_TYPES.join(", ")}`]);
        }
        const text = arg.slice(colon + 1).trim();
        if (text.length === 0)
            throw new AxiError(`${commandPath}: --keyword "${arg}" has empty text`, "VALIDATION_ERROR");
        specs.push({ text, matchType: matchTypeOf(arg.slice(0, colon)) });
    }
    if (keywordsJson !== undefined) {
        const raw = keywordsJson.startsWith("@") ? readFileSync(keywordsJson.slice(1), "utf8") : keywordsJson;
        let parsed;
        try {
            parsed = JSON.parse(raw);
        }
        catch {
            throw new AxiError(`${commandPath}: --keywords must be a JSON array of {text, matchType} (or "MATCH:text" strings), or @file.json`, "VALIDATION_ERROR");
        }
        if (!Array.isArray(parsed))
            throw new AxiError(`${commandPath}: --keywords must be a JSON array`, "VALIDATION_ERROR");
        parsed.forEach((item, index) => {
            if (typeof item === "string") {
                const colon = item.indexOf(":");
                if (colon <= 0)
                    throw new AxiError(`${commandPath}: keywords[${index}] "${item}" must look like "MATCH:text"`, "VALIDATION_ERROR");
                specs.push({ text: item.slice(colon + 1).trim(), matchType: matchTypeOf(item.slice(0, colon)) });
                return;
            }
            const record = asRecord(item);
            const text = record?.["text"];
            const match = record?.["matchType"] ?? record?.["match_type"];
            if (record === undefined || typeof text !== "string" || text.trim().length === 0) {
                throw new AxiError(`${commandPath}: keywords[${index}] must be an object with a non-empty text`, "VALIDATION_ERROR");
            }
            specs.push({ text: text.trim(), matchType: matchTypeOf(match) });
        });
    }
    if (specs.length === 0)
        throw new AxiError(`${commandPath}: --keyword or --keywords is required`, "VALIDATION_ERROR", [`Example: --keyword "EXACT:free shipping"`]);
    if (specs.length > MAX_BATCH_SIZE)
        throw new AxiError(`${commandPath}: at most ${MAX_BATCH_SIZE} keywords per call`, "VALIDATION_ERROR");
    const seen = new Set();
    for (const spec of specs) {
        const key = `${spec.matchType}:${spec.text.toLowerCase()}`;
        if (seen.has(key))
            throw new AxiError(`${commandPath}: duplicate negative keyword [${spec.matchType}] '${spec.text}'`, "VALIDATION_ERROR");
        seen.add(key);
        if (spec.text.length > 80 || spec.text.split(/\s+/).length > 10) {
            throw new AxiError(`${commandPath}: negative keyword '${spec.text.slice(0, 40)}' is too long (max 80 characters, 10 words)`, "VALIDATION_ERROR");
        }
    }
    return specs;
}
function formatKeywordPreview(keywords) {
    const shown = keywords.slice(0, PREVIEW).map((k) => `[${k.matchType}] '${k.text}'`);
    return shown.join(", ") + (keywords.length > PREVIEW ? ` (+${keywords.length - PREVIEW} more)` : "");
}
function levelOf(values, commandPath) {
    const raw = typeof values["level"] === "string" ? values["level"].trim().toUpperCase().replace(/-/g, "_") : undefined;
    if (raw === undefined || !LEVELS.includes(raw)) {
        throw new AxiError(`${commandPath}: --level must be one of ${LEVELS.join(", ")}`, "VALIDATION_ERROR");
    }
    return raw;
}
/** Fail-closed: the shared set must exist and accept negative keywords. */
async function verifyNegativeKeywordSharedSet(ctx, customerId, sharedSetId, view, commandPath) {
    let info;
    try {
        info = await fetchSharedSetInfo(ctx, customerId, sharedSetId, view, commandPath);
    }
    catch (error) {
        throw guardrailError(`Unable to verify shared set '${sharedSetId}' before mutation`, error, ctx.config.secrets);
    }
    if (info === undefined)
        throw new AxiError(`Shared set '${sharedSetId}' was not found in customer '${customerId}'`, "NOT_FOUND", [`List shared sets: \`google-ads-axi shared-sets list\``]);
    if (!NEGATIVE_KEYWORD_SHARED_SET_TYPES.has(info.typeName)) {
        throw new AxiError(`Shared set '${sharedSetId}' has type '${info.typeName || "UNKNOWN"}', which does not accept negative keywords`, "VALIDATION_ERROR", [
            `Expected one of: ${[...NEGATIVE_KEYWORD_SHARED_SET_TYPES].join(", ")}`,
        ]);
    }
    return info;
}
/** Fail-closed least-privilege check: REMOVE only deletes negative keywords. */
async function verifyExistingAreNegativeKeywords(ctx, customerId, level, resourceNames, view, commandPath) {
    let existing;
    try {
        existing = await fetchExistingCriteriaForRemove(ctx, customerId, level, resourceNames, view, commandPath);
    }
    catch (error) {
        throw guardrailError("Unable to verify that target criteria are negative keywords before removal", error, ctx.config.secrets);
    }
    for (const rn of resourceNames) {
        const info = existing.get(rn);
        if (info === undefined)
            continue;
        if (level === "SHARED_SET") {
            if (info.typeName !== "KEYWORD" || info.sharedSetType === undefined || !NEGATIVE_KEYWORD_SHARED_SET_TYPES.has(info.sharedSetType)) {
                throw new AxiError(`Refusing to remove '${rn}': not a negative keyword criterion (type=${info.typeName || "UNKNOWN"}, shared_set_type=${info.sharedSetType || "UNKNOWN"})`, "VALIDATION_ERROR");
            }
        }
        else if (info.typeName !== "KEYWORD" || info.negative !== true) {
            throw new AxiError(`Refusing to remove '${rn}': not a negative keyword (type=${info.typeName || "UNKNOWN"}, negative=${info.negative})`, "VALIDATION_ERROR", [
                "Use the generic engine (`google-ads-axi <collection> mutate`) for positive or non-keyword criteria",
            ]);
        }
    }
    return existing;
}
/** ENABLED campaigns a shared set's new negatives would apply to. */
async function sharedSetBlastRadius(ctx, customerId, info, view, commandPath) {
    if (info.typeName === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS") {
        const attached = await fetchAccountSharedSetCriterionRn(ctx, customerId, info.id, "NEGATIVE_KEYWORD_LIST", view, commandPath);
        if (attached === undefined)
            return { summary: "Account-level shared set is not currently attached to the account (0 ENABLED campaigns affected)", enabledCampaignIds: [], accountWide: false };
        const enabled = await fetchEnabledAccountCampaigns(ctx, customerId, view, commandPath);
        return { summary: formatBlastRadius(enabled, { accountWide: true }), enabledCampaignIds: enabled.map((c) => c.id), accountWide: true };
    }
    const attached = await fetchSharedSetAttachedCampaigns(ctx, customerId, info.id, view, commandPath);
    const enabled = attached.filter((c) => c.statusName === "ENABLED");
    return { summary: formatBlastRadius(enabled, { totalAttached: attached.length }), enabledCampaignIds: enabled.map((c) => c.id), accountWide: false };
}
export async function negativeKeywordsCommand(args, ctx) {
    const sub = args[0];
    if (isHelpArg(sub))
        return NEGATIVE_KEYWORDS_HELP;
    const action = sub === "create" ? "add" : sub;
    if (action !== "list" && action !== "add" && action !== "remove") {
        throw new AxiError(`google-ads-axi negative-keywords: unknown subcommand "${sub}"`, "VALIDATION_ERROR", ["Valid: list, add, remove", "Run `google-ads-axi negative-keywords --help` for usage"]);
    }
    const commandPath = `google-ads-axi negative-keywords ${action}`;
    const { values, positionals } = parseFlags(args.slice(1), commandPath, FLAGS);
    if (positionals.length > 0) {
        throw new AxiError(`${commandPath}: unexpected argument${positionals.length > 1 ? "s" : ""}: ${positionals.join(" ")}`, "VALIDATION_ERROR");
    }
    const level = levelOf(values, commandPath);
    const config = LEVEL_CONFIGS[level];
    const view = viewOptions(values, ctx, commandPath);
    const targetRaw = requireString(values, "target", commandPath);
    const target = targetRaw === undefined ? undefined : validateNumericId(targetRaw, "--target");
    requireAuth(ctx, commandPath);
    const customer = await customerFrom(values, ctx, commandPath);
    if (action === "list") {
        const limit = optionalInt(values, "limit", { min: 1, max: 10_000 }) ?? 200;
        const match = typeof values["match"] === "string" ? values["match"].trim().toUpperCase() : undefined;
        if (match !== undefined && !MATCH_TYPES.includes(match)) {
            throw new AxiError(`${commandPath}: --match must be one of ${MATCH_TYPES.join(", ")}`, "VALIDATION_ERROR");
        }
        const contains = requireString(values, "text-contains", commandPath);
        const res = config.criterionResource;
        const where = level === "SHARED_SET" ? [`${res}.type = 'KEYWORD'`] : [`${res}.type = 'KEYWORD'`, `${res}.negative = TRUE`];
        if (target !== undefined)
            where.push(`${config.parentResource}.id = ${target}`);
        if (match !== undefined)
            where.push(`${res}.keyword.match_type = '${match}'`);
        if (contains !== undefined)
            where.push(`${res}.keyword.text CONTAINS IGNORE CASE '${contains.replace(/'/g, "\\'")}'`);
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT ${res}.resource_name, ${res}.keyword.text, ${res}.keyword.match_type, ${config.parentResource}.id, ${config.parentResource}.name FROM ${res} WHERE ${where.join(" AND ")} ORDER BY ${res}.keyword.text LIMIT ${limit}`,
            maxRows: limit,
        });
        const rows = result.rows.map((row) => {
            const rn = String(row[`${res}.resource_name`] ?? "");
            return {
                criterion_id: rn.includes("~") ? (rn.split("~").pop() ?? "") : extractId(rn),
                parent_id: row[`${config.parentResource}.id`],
                parent_name: row[`${config.parentResource}.name`],
                text: row[`${res}.keyword.text`],
                match: row[`${res}.keyword.match_type`],
            };
        });
        const out = { count: rows.length, level };
        if (rows.length === 0) {
            out["result"] = `0 negative keywords at ${level}${target ? ` ${target}` : ""}`;
            out["help"] = [`Add one: \`google-ads-axi negative-keywords add --level ${level} --target <id> --keyword "EXACT:term"\``];
        }
        else {
            out["negative_keywords"] = stableRows(rows);
            out["help"] = [
                `Remove one: \`google-ads-axi negative-keywords remove --level ${level} --target ${rows[0]?.parent_id ?? "<id>"} --remove ${rows[0]?.criterion_id}\``,
                `Other criteria (placements, audiences): \`google-ads-axi ${config.collection} mutate ...\``,
            ];
        }
        return renderResult(out, view.json);
    }
    const keywordArgs = stringList(values, "keyword");
    const keywordsJson = typeof values["keywords"] === "string" ? values["keywords"] : undefined;
    const removeIds = stringList(values, "remove");
    const resourceNamesRaw = splitCsv(values["resource-names"]);
    if (action === "add") {
        if (removeIds.length > 0 || resourceNamesRaw.length > 0)
            throw new AxiError(`${commandPath}: --remove/--resource-names are only valid for remove`, "VALIDATION_ERROR");
        if (target === undefined)
            throw new AxiError(`${commandPath}: --target is required to add ${level} negative keywords`, "VALIDATION_ERROR");
        const keywords = parseKeywordSpecs(keywordArgs, keywordsJson, commandPath);
        if (values["confirm"] === true)
            requireWrite(ctx, commandPath, `add ${keywords.length} negative keyword(s) to ${level} ${target}`);
        const parent = `customers/${customer.id}/${config.parentPrefix}/${target}`;
        const payload = { tool: "manage_negative_keywords", operation: "CREATE", level, target_id: target, keywords: keywords.map((k) => ({ text: k.text, match_type: k.matchType })), target_resource_names: null };
        const items = buildChangeItems("CREATE", config.entity, parent, {
            Level: level,
            Target: parent,
            "Keyword Count": keywords.length,
            Keywords: formatKeywordPreview(keywords),
        });
        const broadSingles = keywords.filter((k) => isSingleWordBroad(k.text, k.matchType)).map((k) => k.text);
        if (broadSingles.length > 0) {
            const shown = broadSingles.slice(0, MAX_DISPLAY_ITEMS).map((w) => `'${w}'`).join(", ");
            items.push(changeItem("CREATE", config.entity, parent, "Warning: Single-Word BROAD Negative", `Single-word BROAD negative keyword(s) (${shown}${broadSingles.length > MAX_DISPLAY_ITEMS ? ` (+${broadSingles.length - MAX_DISPLAY_ITEMS} more)` : ""}) block all queries containing that word in any order. Consider PHRASE or EXACT match unless broad blocking is intended.`));
        }
        const operations = keywords.map((k) => ({
            create: {
                [config.parentField]: parent,
                ...(level === "SHARED_SET" ? {} : { negative: true }),
                keyword: { text: k.text, matchType: k.matchType },
            },
        }));
        const path = `customers/${customer.id}/${config.collection}:mutate`;
        const call = (validateOnly) => ctx.client.request("POST", path, { operations, validateOnly }, callOptions(view, commandPath));
        return proposeAndConfirm({
            commandPath,
            customerId: customer.id,
            action: `add ${level} negative keyword(s)`,
            confirm: values["confirm"] === true,
            checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
            payload,
            items,
            full: view.full,
            validate: async () => {
                let info;
                if (level === "SHARED_SET")
                    info = await verifyNegativeKeywordSharedSet(ctx, customer.id, target, view, commandPath);
                await call(true);
                let conflictCampaignIds;
                let conflictAdGroupId;
                let accountWide = false;
                if (level === "CAMPAIGN")
                    conflictCampaignIds = [target];
                else if (level === "AD_GROUP")
                    conflictAdGroupId = target;
                else if (info !== undefined) {
                    items.push(...buildChangeItems("CREATE", config.entity, parent, { "Shared Set Name": info.name || undefined, "Shared Set Type": info.typeName || undefined, "Current Shared Set Members": info.memberCount }));
                    try {
                        const blast = await sharedSetBlastRadius(ctx, customer.id, info, view, commandPath);
                        items.push(changeItem("CREATE", config.entity, parent, "Scope Blast Radius (Affected ENABLED Campaigns)", blast.summary));
                        if (blast.accountWide)
                            accountWide = true;
                        else if (blast.enabledCampaignIds.length > 0)
                            conflictCampaignIds = blast.enabledCampaignIds;
                    }
                    catch (error) {
                        items.push(changeItem("CREATE", config.entity, parent, "Warning: Blast Radius Check Unavailable", `Could not query affected ENABLED campaigns for shared set '${info.id}': ${error instanceof Error ? error.message : String(error)}`));
                    }
                }
                try {
                    const positives = await fetchActivePositiveKeywords(ctx, customer.id, { campaignIds: conflictCampaignIds, adGroupId: conflictAdGroupId, accountWide }, view, commandPath);
                    const conflicts = findPositiveKeywordConflicts(keywords.map((k) => [k.text, k.matchType]), positives);
                    if (conflicts.length > 0)
                        items.push(changeItem("CREATE", config.entity, parent, "Warning: Positive Keyword Conflicts", formatConflictWarnings(conflicts), undefined, view.full));
                }
                catch (error) {
                    items.push(changeItem("CREATE", config.entity, parent, "Warning: Positive Keyword Conflict Check Unavailable", `Could not inspect active positive keywords for conflicts: ${error instanceof Error ? error.message : String(error)}`));
                }
            },
            commit: async () => {
                if (level === "SHARED_SET")
                    await verifyNegativeKeywordSharedSet(ctx, customer.id, target, view, commandPath);
                const response = await call(false);
                const results = asRecords(asRecord(response.body)?.["results"]);
                const ids = results.map((r) => extractId(typeof r["resourceName"] === "string" ? r["resourceName"] : ""));
                return {
                    negative_keywords: { count: results.length, ids: ids.slice(0, PREVIEW), resource_names: results.map((r) => r["resourceName"]).filter((r) => typeof r === "string").slice(0, PREVIEW) },
                    message: `Successfully created ${results.length} ${level} negative keyword(s). IDs: ${ids.slice(0, PREVIEW).join(", ")}${ids.length > PREVIEW ? ` (+${ids.length - PREVIEW} more)` : ""}`,
                };
            },
            help: [`List: \`google-ads-axi negative-keywords list --level ${level} --target ${target}\``],
        });
    }
    // remove
    if (keywordArgs.length > 0 || keywordsJson !== undefined)
        throw new AxiError(`${commandPath}: --keyword/--keywords are only valid for add`, "VALIDATION_ERROR");
    if (removeIds.length > 0 && resourceNamesRaw.length > 0)
        throw new AxiError(`${commandPath}: pass either --remove (with --target) or --resource-names, not both`, "VALIDATION_ERROR");
    let targets;
    if (resourceNamesRaw.length > 0) {
        targets = validateCriterionResourceNames(resourceNamesRaw, customer.id, config.resourcePrefix, target);
    }
    else if (removeIds.length > 0) {
        if (target === undefined)
            throw new AxiError(`${commandPath}: --target is required when removing by --remove`, "VALIDATION_ERROR");
        targets = validateNumericIdList(removeIds, "--remove").map((cid) => [`customers/${customer.id}/${config.resourcePrefix}/${target}~${cid}`, target, cid]);
    }
    else {
        throw new AxiError(`${commandPath}: pass --remove <criterion-id> (with --target) or --resource-names`, "VALIDATION_ERROR");
    }
    const targetRns = targets.map(([rn]) => rn);
    const parent = target !== undefined ? `customers/${customer.id}/${config.parentPrefix}/${target}` : undefined;
    const primaryKey = parent ?? (targetRns.length === 1 ? targetRns[0] ?? "" : `${targetRns.length} criteria`);
    if (values["confirm"] === true)
        requireWrite(ctx, commandPath, `remove ${targetRns.length} ${level} negative keyword(s)`);
    const payload = { tool: "manage_negative_keywords", operation: "REMOVE", level, target_id: target, keywords: null, target_resource_names: targetRns };
    const previewRns = targetRns.slice(0, PREVIEW).join(", ") + (targetRns.length > PREVIEW ? ` (+${targetRns.length - PREVIEW} more)` : "");
    const items = buildChangeItems("REMOVE", config.entity, primaryKey, { Level: level, Target: parent, "Removal Count": targetRns.length, "Criterion Resource Names": previewRns });
    const operations = targetRns.map((rn) => ({ remove: rn }));
    const path = `customers/${customer.id}/${config.collection}:mutate`;
    const call = (validateOnly) => ctx.client.request("POST", path, { operations, validateOnly }, callOptions(view, commandPath));
    return proposeAndConfirm({
        commandPath,
        customerId: customer.id,
        action: `remove ${level} negative keyword(s)`,
        confirm: values["confirm"] === true,
        checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
        payload,
        items,
        full: view.full,
        validate: async () => {
            const existing = await verifyExistingAreNegativeKeywords(ctx, customer.id, level, targetRns, view, commandPath);
            await call(true);
            const removed = targetRns.slice(0, PREVIEW).flatMap((rn) => {
                const info = existing.get(rn);
                return info?.keywordText ? [`[${info.keywordMatchType ?? "UNKNOWN"}] '${info.keywordText}' (${rn.split("~").pop() ?? ""})`] : [];
            });
            if (removed.length > 0) {
                items.push(changeItem("REMOVE", config.entity, primaryKey, "Negative Keywords Being Removed", removed.join(", ") + (targetRns.length > PREVIEW ? ` (+${targetRns.length - PREVIEW} more)` : "")));
            }
            if (level === "SHARED_SET") {
                const sharedSetIds = [...new Set(targets.map(([, pid]) => pid))].slice(0, MAX_DISPLAY_ITEMS);
                for (const ssId of sharedSetIds) {
                    try {
                        const info = await fetchSharedSetInfo(ctx, customer.id, ssId, view, commandPath);
                        if (info === undefined)
                            continue;
                        const blast = await sharedSetBlastRadius(ctx, customer.id, info, view, commandPath);
                        items.push(changeItem("REMOVE", config.entity, `customers/${customer.id}/sharedSets/${ssId}`, "Scope Blast Radius (Affected ENABLED Campaigns)", `${info.name ? `${info.name} (${info.id})` : `Shared Set ${info.id}`}: ${blast.summary}`));
                    }
                    catch (error) {
                        items.push(changeItem("REMOVE", config.entity, `customers/${customer.id}/sharedSets/${ssId}`, "Warning: Blast Radius Check Unavailable", `Could not query affected ENABLED campaigns for shared set '${ssId}': ${error instanceof Error ? error.message : String(error)}`));
                    }
                }
            }
        },
        commit: async () => {
            await verifyExistingAreNegativeKeywords(ctx, customer.id, level, targetRns, view, commandPath);
            const response = await call(false);
            const results = asRecords(asRecord(response.body)?.["results"]);
            const ids = results.map((r) => extractId(typeof r["resourceName"] === "string" ? r["resourceName"] : ""));
            return {
                negative_keywords: { removed_count: results.length, ids: ids.slice(0, PREVIEW) },
                message: `Successfully removed ${results.length} ${level} negative keyword(s). IDs: ${ids.slice(0, PREVIEW).join(", ")}${ids.length > PREVIEW ? ` (+${ids.length - PREVIEW} more)` : ""}`,
            };
        },
        help: [`List remaining: \`google-ads-axi negative-keywords list --level ${level}${target ? ` --target ${target}` : ""}\``],
    });
}
