import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { isHelpArg, optionalInt, parseFlags, requireString, splitCsv, } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { extractId, validateNumericId, validateNumericIdList, validateSharedSetName } from "../lib/ids.js";
import { stableRows } from "../lib/present.js";
import { buildChangeItems, changeItem, proposeAndConfirm } from "../lib/propose.js";
import { COMMON_FLAGS, CONFIRM_FLAG, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { runSearch } from "../engine/search.js";
import { ACCOUNT_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES, CAMPAIGN_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES, NEGATIVE_SHARED_SET_TYPES, fetchAccountSharedSetCriterionRn, fetchActivePositiveKeywords, fetchCampaignsByIds, fetchEnabledAccountCampaigns, fetchSharedSetAttachedCampaigns, fetchSharedSetInfo, fetchSharedSetKeywords, findPositiveKeywordConflicts, formatBlastRadius, formatConflictWarnings, guardrailError, } from "../engine/guardrails.js";
import { asRecord, asRecords } from "../api/client.js";
export const SHARED_SETS_HELP = `google-ads-axi shared-sets - negative shared sets and their campaign / account links

usage:
  shared-sets list [--type NEGATIVE_KEYWORDS|NEGATIVE_PLACEMENTS|ACCOUNT_LEVEL_NEGATIVE_KEYWORDS] [--name-contains <text>] [--limit <n>]
  shared-sets create --name "Competitor terms" --type NEGATIVE_KEYWORDS|NEGATIVE_PLACEMENTS|ACCOUNT_LEVEL_NEGATIVE_KEYWORDS
  shared-sets rename <id> --name "..."                         (UPDATE)
  shared-sets remove <id>
  shared-sets attach <id> --campaigns <id,id,...>              ATTACH_TO_CAMPAIGNS (NEGATIVE_KEYWORDS / NEGATIVE_PLACEMENTS)
  shared-sets detach <id> --campaigns <id,id,...>              DETACH_FROM_CAMPAIGNS
  shared-sets attach-account <id>                              ATTACH_TO_ACCOUNT (ACCOUNT_LEVEL_NEGATIVE_KEYWORDS / NEGATIVE_PLACEMENTS)
  shared-sets detach-account <id>                              DETACH_FROM_ACCOUNT

Only negative shared sets are managed here (blast radius and keyword-conflict
guardrails depend on it). Add keywords to a set with
\`google-ads-axi negative-keywords add --level SHARED_SET --target <id> ...\`.

Workflow: run without --confirm to validate and get a checksum; rerun the exact
same command with --confirm --checksum <checksum> to commit.

examples:
  google-ads-axi shared-sets list
  google-ads-axi shared-sets create --name "Competitor terms" --type NEGATIVE_KEYWORDS
  google-ads-axi shared-sets attach 555 --campaigns 1234567890,1234567891
  google-ads-axi shared-sets attach-account 556
  google-ads-axi shared-sets remove 555`;
const FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    name: { type: "string" },
    type: { type: "string" },
    campaigns: { type: "string" },
    "name-contains": { type: "string" },
    limit: { type: "string" },
};
const TYPES = ["NEGATIVE_KEYWORDS", "NEGATIVE_PLACEMENTS", "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS"];
const PREVIEW = 25;
const SUBCOMMANDS = {
    list: "list",
    create: "create",
    update: "update",
    rename: "update",
    remove: "remove",
    attach: "attach",
    "attach-to-campaigns": "attach",
    "attach_to_campaigns": "attach",
    "attachtocampaigns": "attach",
    detach: "detach",
    "detach-from-campaigns": "detach",
    "detach_from_campaigns": "detach",
    "detachfromcampaigns": "detach",
    "attach-account": "attach-account",
    "attach_to_account": "attach-account",
    "attachtoaccount": "attach-account",
    "detach-account": "detach-account",
    "detach_from_account": "detach-account",
    "detachfromaccount": "detach-account",
};
const OPERATION_OF = {
    create: "CREATE",
    update: "UPDATE",
    remove: "REMOVE",
    attach: "ATTACH_TO_CAMPAIGNS",
    detach: "DETACH_FROM_CAMPAIGNS",
    "attach-account": "ATTACH_TO_ACCOUNT",
    "detach-account": "DETACH_FROM_ACCOUNT",
};
function typeOf(raw, commandPath) {
    if (raw === undefined)
        return undefined;
    const upper = raw.trim().toUpperCase().replace(/-/g, "_");
    if (!TYPES.includes(upper)) {
        throw new AxiError(`${commandPath}: --type must be one of ${TYPES.join(", ")}`, "VALIDATION_ERROR");
    }
    return upper;
}
/** Fail-closed: the shared set must exist, be a negative set, and match the operation's attach level. */
async function verifySharedSet(ctx, customerId, sharedSetId, op, view, commandPath) {
    let info;
    try {
        info = await fetchSharedSetInfo(ctx, customerId, sharedSetId, view, commandPath);
    }
    catch (error) {
        throw guardrailError(`Unable to verify shared set '${sharedSetId}' before ${op.toLowerCase()}`, error, ctx.config.secrets);
    }
    if (info === undefined)
        throw new AxiError(`Shared set '${sharedSetId}' was not found in customer '${customerId}'`, "NOT_FOUND");
    if (!NEGATIVE_SHARED_SET_TYPES.has(info.typeName)) {
        throw new AxiError(`Refusing to ${op.toLowerCase()} shared set '${sharedSetId}': its type is '${info.typeName || "UNKNOWN"}'; this command only manages negative shared sets (${[...NEGATIVE_SHARED_SET_TYPES].join(", ")})`, "VALIDATION_ERROR");
    }
    const campaignLevel = op === "ATTACH_TO_CAMPAIGNS" || op === "DETACH_FROM_CAMPAIGNS";
    const accountLevel = op === "ATTACH_TO_ACCOUNT" || op === "DETACH_FROM_ACCOUNT";
    if (campaignLevel && !CAMPAIGN_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES.has(info.typeName)) {
        const suggested = op === "ATTACH_TO_CAMPAIGNS" ? "attach-account" : "detach-account";
        throw new AxiError(`Shared set '${sharedSetId}' has type '${info.typeName}', which attaches at the account level rather than individual campaigns. Use \`${suggested}\` instead`, "VALIDATION_ERROR");
    }
    if (accountLevel && !ACCOUNT_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES.has(info.typeName)) {
        const suggested = op === "ATTACH_TO_ACCOUNT" ? "attach" : "detach";
        throw new AxiError(`Shared set '${sharedSetId}' has type '${info.typeName}', which attaches to individual campaigns rather than the account. Use \`${suggested} --campaigns ...\``, "VALIDATION_ERROR");
    }
    return info;
}
function accountCriterionType(typeName) {
    if (typeName === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS")
        return "NEGATIVE_KEYWORD_LIST";
    if (typeName === "NEGATIVE_PLACEMENTS")
        return "PLACEMENT_LIST";
    throw new AxiError(`Shared set type '${typeName}' cannot be attached at the account level`, "VALIDATION_ERROR");
}
/** Shared set metadata + affected ENABLED campaigns (including account-wide links for placement lists). */
async function appendBlastRadius(items, ctx, customerId, op, entity, primaryKey, info, view, commandPath) {
    items.push(...buildChangeItems(op, entity, primaryKey, { "Shared Set Name": op === "UPDATE" ? undefined : info.name || undefined, "Shared Set Type": info.typeName || undefined, "Member Count": info.memberCount }));
    try {
        let summary;
        let accountWide = false;
        if (info.typeName === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS") {
            const attached = await fetchAccountSharedSetCriterionRn(ctx, customerId, info.id, "NEGATIVE_KEYWORD_LIST", view, commandPath);
            if (attached !== undefined) {
                summary = formatBlastRadius(await fetchEnabledAccountCampaigns(ctx, customerId, view, commandPath), { accountWide: true });
                accountWide = true;
            }
            else {
                summary = "Not currently attached to the account (0 ENABLED campaigns affected)";
            }
        }
        else {
            const attached = await fetchSharedSetAttachedCampaigns(ctx, customerId, info.id, view, commandPath);
            const enabled = attached.filter((c) => c.statusName === "ENABLED");
            summary = formatBlastRadius(enabled, { totalAttached: attached.length });
            if (info.typeName === "NEGATIVE_PLACEMENTS" && (await fetchAccountSharedSetCriterionRn(ctx, customerId, info.id, "PLACEMENT_LIST", view, commandPath)) !== undefined) {
                summary = `${summary}; also attached account-wide (${formatBlastRadius(await fetchEnabledAccountCampaigns(ctx, customerId, view, commandPath), { accountWide: true })})`;
            }
        }
        items.push(changeItem(op, entity, primaryKey, "Scope Blast Radius (Affected ENABLED Campaigns)", summary));
        return { accountWide };
    }
    catch (error) {
        items.push(changeItem(op, entity, primaryKey, "Warning: Blast Radius Check Unavailable", `Could not query affected ENABLED campaigns for shared set '${info.id}': ${error instanceof Error ? error.message : String(error)}`));
        return { accountWide: false };
    }
}
async function appendAttachConflicts(items, ctx, customerId, op, entity, primaryKey, sharedSetId, view, commandPath, scope) {
    try {
        const keywords = await fetchSharedSetKeywords(ctx, customerId, sharedSetId, view, commandPath);
        if (keywords.length === 0)
            return;
        const positives = await fetchActivePositiveKeywords(ctx, customerId, scope, view, commandPath);
        const conflicts = findPositiveKeywordConflicts(keywords, positives);
        if (conflicts.length > 0)
            items.push(changeItem(op, entity, primaryKey, "Warning: Positive Keyword Conflicts", formatConflictWarnings(conflicts)));
    }
    catch (error) {
        items.push(changeItem(op, entity, primaryKey, "Warning: Positive Keyword Conflict Check Unavailable", `Could not inspect active positive keywords for conflicts: ${error instanceof Error ? error.message : String(error)}`));
    }
}
export async function sharedSetsCommand(args, ctx) {
    const rawSub = args[0];
    if (isHelpArg(rawSub))
        return SHARED_SETS_HELP;
    const sub = SUBCOMMANDS[rawSub.toLowerCase()];
    if (sub === undefined) {
        throw new AxiError(`google-ads-axi shared-sets: unknown subcommand "${rawSub}"`, "VALIDATION_ERROR", ["Valid: list, create, rename, remove, attach, detach, attach-account, detach-account"]);
    }
    const commandPath = `google-ads-axi shared-sets ${sub}`;
    const { values, positionals } = parseFlags(args.slice(1), commandPath, FLAGS);
    const view = viewOptions(values, ctx, commandPath);
    if (sub === "list") {
        if (positionals.length > 0)
            throw new AxiError(`${commandPath}: unexpected argument: ${positionals.join(" ")}`, "VALIDATION_ERROR");
        const type = typeOf(typeof values["type"] === "string" ? values["type"] : undefined, commandPath);
        const contains = requireString(values, "name-contains", commandPath);
        const limit = optionalInt(values, "limit", { min: 1, max: 10_000 }) ?? 100;
        requireAuth(ctx, commandPath);
        const customer = await customerFrom(values, ctx, commandPath);
        const where = ["shared_set.status = 'ENABLED'"];
        if (type !== undefined)
            where.push(`shared_set.type = '${type}'`);
        else
            where.push(`shared_set.type IN (${[...NEGATIVE_SHARED_SET_TYPES].map((t) => `'${t}'`).join(", ")})`);
        if (contains !== undefined)
            where.push(`shared_set.name CONTAINS IGNORE CASE '${contains.replace(/'/g, "\\'")}'`);
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT shared_set.id, shared_set.name, shared_set.type, shared_set.status, shared_set.member_count, shared_set.reference_count FROM shared_set WHERE ${where.join(" AND ")} ORDER BY shared_set.name LIMIT ${limit}`,
            maxRows: limit,
        });
        const rows = result.rows.map((row) => ({ id: row["shared_set.id"], name: row["shared_set.name"], type: row["shared_set.type"], members: row["shared_set.member_count"], campaign_links: row["shared_set.reference_count"] }));
        const out = { count: rows.length };
        if (rows.length === 0) {
            out["result"] = "0 negative shared sets matched";
            out["help"] = [`Create one: \`google-ads-axi shared-sets create --name "..." --type NEGATIVE_KEYWORDS\``];
        }
        else {
            out["shared_sets"] = stableRows(rows);
            const first = rows[0];
            out["help"] = [
                `Add keywords: \`google-ads-axi negative-keywords add --level SHARED_SET --target ${first?.id} --keyword "EXACT:term"\``,
                first?.type === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS" ? `Attach: \`google-ads-axi shared-sets attach-account ${first.id}\`` : `Attach: \`google-ads-axi shared-sets attach ${first?.id} --campaigns <id,id>\``,
            ];
        }
        return renderResult(out, view.json);
    }
    const op = OPERATION_OF[sub] ?? sub.toUpperCase();
    requireAuth(ctx, commandPath);
    const customer = await customerFrom(values, ctx, commandPath);
    const name = requireString(values, "name", commandPath);
    const campaignsRaw = splitCsv(values["campaigns"]);
    const positionalId = positionals[0];
    let cleanedName;
    let resolvedType;
    let sharedSetId;
    let campaignIds;
    let sharedSetRn;
    const requireId = () => {
        const raw = positionalId ?? (typeof values["id"] === "string" ? values["id"] : undefined);
        if (raw === undefined)
            throw new AxiError(`${commandPath}: <shared-set-id> is required`, "VALIDATION_ERROR", [`List ids: \`google-ads-axi shared-sets list\``]);
        return validateNumericId(raw, "shared-set-id");
    };
    if (op === "CREATE") {
        if (positionalId !== undefined || campaignsRaw.length > 0)
            throw new AxiError(`${commandPath}: a shared set id and --campaigns are not valid for create`, "VALIDATION_ERROR");
        if (name === undefined)
            throw new AxiError(`${commandPath}: --name is required for create`, "VALIDATION_ERROR");
        cleanedName = validateSharedSetName(name);
        resolvedType = typeOf(typeof values["type"] === "string" ? values["type"] : undefined, commandPath);
        if (resolvedType === undefined)
            throw new AxiError(`${commandPath}: --type is required for create (${TYPES.join(", ")})`, "VALIDATION_ERROR");
    }
    else if (op === "UPDATE") {
        if (values["type"] !== undefined)
            throw new AxiError(`${commandPath}: --type is immutable; it cannot be changed with rename`, "VALIDATION_ERROR");
        if (campaignsRaw.length > 0)
            throw new AxiError(`${commandPath}: --campaigns is not valid for rename`, "VALIDATION_ERROR");
        sharedSetId = requireId();
        if (name === undefined)
            throw new AxiError(`${commandPath}: --name is required for rename`, "VALIDATION_ERROR");
        cleanedName = validateSharedSetName(name);
    }
    else if (op === "REMOVE") {
        if (name !== undefined || values["type"] !== undefined || campaignsRaw.length > 0)
            throw new AxiError(`${commandPath}: --name, --type, and --campaigns are not valid for remove`, "VALIDATION_ERROR");
        sharedSetId = requireId();
    }
    else if (op === "ATTACH_TO_CAMPAIGNS" || op === "DETACH_FROM_CAMPAIGNS") {
        if (name !== undefined || values["type"] !== undefined)
            throw new AxiError(`${commandPath}: --name and --type are not valid for ${op.toLowerCase()}`, "VALIDATION_ERROR");
        sharedSetId = requireId();
        if (campaignsRaw.length === 0)
            throw new AxiError(`${commandPath}: --campaigns is required (${op === "ATTACH_TO_CAMPAIGNS" ? "attach to" : "detach from"} campaigns)`, "VALIDATION_ERROR");
        campaignIds = validateNumericIdList(campaignsRaw, "--campaigns");
    }
    else {
        if (name !== undefined || values["type"] !== undefined || campaignsRaw.length > 0)
            throw new AxiError(`${commandPath}: --name, --type, and --campaigns are not valid for ${op.toLowerCase()}`, "VALIDATION_ERROR");
        sharedSetId = requireId();
    }
    if (positionals.length > 1)
        throw new AxiError(`${commandPath}: unexpected argument: ${positionals.slice(1).join(" ")}`, "VALIDATION_ERROR");
    if (sharedSetId !== undefined)
        sharedSetRn = `customers/${customer.id}/sharedSets/${sharedSetId}`;
    if (values["confirm"] === true)
        requireWrite(ctx, commandPath, `${op.toLowerCase().replace(/_/g, " ")} shared negative set`);
    const entity = op === "ATTACH_TO_CAMPAIGNS" || op === "DETACH_FROM_CAMPAIGNS" ? "Campaign Shared Negative Set Link" : op === "ATTACH_TO_ACCOUNT" || op === "DETACH_FROM_ACCOUNT" ? "Account Shared Negative Set Link" : "Shared Negative Set";
    const primaryKey = sharedSetRn ?? cleanedName ?? "";
    const payload = { tool: "manage_shared_negative_sets", operation: op, name: cleanedName, shared_set_type: resolvedType, shared_set_id: sharedSetId, campaign_ids: campaignIds };
    const campaignsPreview = campaignIds ? campaignIds.slice(0, PREVIEW).join(", ") + (campaignIds.length > PREVIEW ? ` (+${campaignIds.length - PREVIEW} more)` : "") : undefined;
    const items = buildChangeItems(op, entity, primaryKey, {
        "Shared Set ID": sharedSetId,
        "Shared Set Resource Name": sharedSetRn,
        Name: cleanedName,
        "Shared Set Type": resolvedType,
        "Target Campaign Count": campaignIds?.length,
        "Target Campaign IDs": campaignsPreview,
    });
    const sharedSetCall = (validateOnly) => {
        const operation = op === "CREATE"
            ? { create: { name: cleanedName, type: resolvedType } }
            : op === "UPDATE"
                ? { update: { resourceName: sharedSetRn, name: cleanedName }, updateMask: "name" }
                : { remove: sharedSetRn };
        return ctx.client.request("POST", `customers/${customer.id}/sharedSets:mutate`, { operations: [operation], validateOnly }, callOptions(view, commandPath));
    };
    const campaignCall = (validateOnly) => {
        const operations = (campaignIds ?? []).map((campaignId) => op === "ATTACH_TO_CAMPAIGNS"
            ? { create: { campaign: `customers/${customer.id}/campaigns/${campaignId}`, sharedSet: sharedSetRn } }
            : { remove: `customers/${customer.id}/campaignSharedSets/${campaignId}~${sharedSetId}` });
        return ctx.client.request("POST", `customers/${customer.id}/campaignSharedSets:mutate`, { operations, validateOnly }, callOptions(view, commandPath));
    };
    const accountCall = async (validateOnly, info) => {
        let operation;
        if (op === "ATTACH_TO_ACCOUNT") {
            operation = info.typeName === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS" ? { create: { negativeKeywordList: { sharedSet: sharedSetRn } } } : { create: { placementList: { sharedSet: sharedSetRn } } };
        }
        else {
            let rn;
            try {
                rn = await fetchAccountSharedSetCriterionRn(ctx, customer.id, info.id, accountCriterionType(info.typeName), view, commandPath);
            }
            catch (error) {
                throw guardrailError(`Unable to look up the account-level attachment for shared set '${info.id}'`, error, ctx.config.secrets);
            }
            if (rn === undefined)
                throw new AxiError(`Shared set '${info.id}' is not currently attached at the account level`, "NOT_FOUND");
            operation = { remove: rn };
        }
        return ctx.client.request("POST", `customers/${customer.id}/customerNegativeCriteria:mutate`, { operations: [operation], validateOnly }, callOptions(view, commandPath));
    };
    const idOf = (response) => {
        const first = asRecords(asRecord(response.body)?.["results"])[0];
        const rn = first?.["resourceName"];
        return typeof rn === "string" ? rn : undefined;
    };
    const helpLines = ["List: `google-ads-axi shared-sets list`"];
    helpLines.push(op === "CREATE" && resolvedType !== "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS"
        ? `Add keywords: \`google-ads-axi negative-keywords add --level SHARED_SET --target <new-id> --keyword "EXACT:term"\``
        : `Keywords in the set: \`google-ads-axi negative-keywords list --level SHARED_SET --target ${sharedSetId ?? "<id>"}\``);
    return proposeAndConfirm({
        commandPath,
        customerId: customer.id,
        action: op.toLowerCase().replace(/_/g, " "),
        confirm: values["confirm"] === true,
        checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
        payload,
        items,
        full: view.full,
        validate: async () => {
            if (op === "CREATE") {
                await sharedSetCall(true);
                items.push(changeItem(op, entity, primaryKey, "Scope Blast Radius (Affected ENABLED Campaigns)", "0 ENABLED campaigns (newly created unattached shared set)"));
                return;
            }
            const info = await verifySharedSet(ctx, customer.id, sharedSetId ?? "", op, view, commandPath);
            if (op === "UPDATE" || op === "REMOVE") {
                await sharedSetCall(true);
                if (op === "UPDATE" && info.name) {
                    const index = items.findIndex((item) => item.field === "Name");
                    if (index >= 0)
                        items[index] = changeItem(op, entity, primaryKey, "Name", cleanedName, info.name);
                }
                await appendBlastRadius(items, ctx, customer.id, op, entity, primaryKey, info, view, commandPath);
                if (op === "REMOVE" && info.referenceCount > 0) {
                    items.push(changeItem(op, entity, primaryKey, "Warning: Shared Set In Use", `Shared set '${info.name || info.id}' currently has ${info.referenceCount} campaign reference(s). Detach it from campaigns before removing if removal fails.`));
                }
                return;
            }
            if (op === "ATTACH_TO_CAMPAIGNS" || op === "DETACH_FROM_CAMPAIGNS") {
                await campaignCall(true);
                items.push(...buildChangeItems(op, entity, primaryKey, { "Shared Set Name": info.name || undefined, "Shared Set Type": info.typeName || undefined, "Member Count": info.memberCount }));
                let enabledTargetIds = [];
                try {
                    const map = await fetchCampaignsByIds(ctx, customer.id, campaignIds ?? [], view, commandPath);
                    const targets = (campaignIds ?? []).map((id) => map.get(id) ?? { id, name: "", statusName: "UNKNOWN" });
                    const enabled = targets.filter((c) => c.statusName === "ENABLED");
                    enabledTargetIds = enabled.map((c) => c.id);
                    items.push(changeItem(op, entity, primaryKey, "Scope Blast Radius (Affected ENABLED Campaigns)", formatBlastRadius(enabled, { totalAttached: targets.length, totalLabel: "target campaigns", nonEnabledLabel: "non-enabled target campaign(s)" })));
                }
                catch (error) {
                    items.push(changeItem(op, entity, primaryKey, "Warning: Blast Radius Check Unavailable", `Could not query target campaign statuses: ${error instanceof Error ? error.message : String(error)}`));
                }
                if (op === "ATTACH_TO_CAMPAIGNS" && info.typeName === "NEGATIVE_KEYWORDS" && enabledTargetIds.length > 0) {
                    await appendAttachConflicts(items, ctx, customer.id, op, entity, primaryKey, info.id, view, commandPath, { campaignIds: enabledTargetIds });
                }
                return;
            }
            await accountCall(true, info);
            let resolvedRemove;
            if (op === "DETACH_FROM_ACCOUNT") {
                resolvedRemove = await fetchAccountSharedSetCriterionRn(ctx, customer.id, info.id, accountCriterionType(info.typeName), view, commandPath);
            }
            items.push(...buildChangeItems(op, entity, primaryKey, { "Shared Set Name": info.name || undefined, "Shared Set Type": info.typeName || undefined, "Member Count": info.memberCount, "Customer Negative Criterion": resolvedRemove }));
            const { accountWide } = await appendBlastRadius(items, ctx, customer.id, op, entity, primaryKey, info, view, commandPath);
            if (op === "ATTACH_TO_ACCOUNT" && info.typeName === "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS" && accountWide) {
                await appendAttachConflicts(items, ctx, customer.id, op, entity, primaryKey, info.id, view, commandPath, { accountWide: true });
            }
        },
        commit: async () => {
            if (op === "CREATE") {
                const rn = idOf(await sharedSetCall(false));
                return { shared_set: { id: extractId(rn), resource_name: rn, type: resolvedType }, message: `Successfully created shared negative set (${resolvedType}). ID: ${extractId(rn)}` };
            }
            const info = await verifySharedSet(ctx, customer.id, sharedSetId ?? "", op, view, commandPath);
            if (op === "UPDATE" || op === "REMOVE") {
                const rn = idOf(await sharedSetCall(false));
                return { shared_set: { id: extractId(rn), resource_name: rn }, message: `Successfully ${op === "UPDATE" ? "updated" : "removed"} shared negative set. ID: ${extractId(rn)}` };
            }
            if (op === "ATTACH_TO_CAMPAIGNS" || op === "DETACH_FROM_CAMPAIGNS") {
                const response = await campaignCall(false);
                const results = asRecords(asRecord(response.body)?.["results"]);
                const ids = results.map((r) => extractId(typeof r["resourceName"] === "string" ? r["resourceName"] : ""));
                const shown = ids.slice(0, PREVIEW).join(", ") + (ids.length > PREVIEW ? ` (+${ids.length - PREVIEW} more)` : "");
                return {
                    links: { count: results.length, campaign_ids: (campaignIds ?? []).slice(0, PREVIEW) },
                    message: `Successfully ${op === "ATTACH_TO_CAMPAIGNS" ? "attached" : "detached"} shared negative set ${sharedSetId} ${op === "ATTACH_TO_CAMPAIGNS" ? "to" : "from"} ${results.length} campaign(s). Resource IDs: ${shown}`,
                };
            }
            const response = await accountCall(false, info);
            const rn = idOf(response);
            return {
                link: { criterion_id: extractId(rn), resource_name: rn },
                message: op === "ATTACH_TO_ACCOUNT"
                    ? `Successfully attached shared negative set ${sharedSetId} at the account level. CustomerNegativeCriterion ID: ${extractId(rn)}`
                    : `Successfully detached shared negative set ${sharedSetId} from the account level. Removed CustomerNegativeCriterion ID: ${extractId(rn)}`,
            };
        },
        help: helpLines,
    });
}
