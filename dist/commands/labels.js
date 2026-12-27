import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { forbidExtraPositionals, isHelpArg, oneOf, optionalInt, parseFlags, requireString, } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { extractId, validateCompositeId, validateNumericId } from "../lib/ids.js";
import { stableRows } from "../lib/present.js";
import { buildChangeItems, proposeAndConfirm } from "../lib/propose.js";
import { COMMON_FLAGS, CONFIRM_FLAG, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { runSearch } from "../engine/search.js";
import { genericFallback } from "../engine/curated.js";
import { asRecord, asRecords } from "../api/client.js";
export const LABELS_HELP = `google-ads-axi labels - labels and label associations

usage:
  labels list [--name-contains <text>] [--status ENABLED|REMOVED]
  labels create --name "Q1 promo" [--background-color "#1A73E8"] [--description "..."]
  labels update <id> [--name "..."] [--background-color "..."] [--description "..."]
  labels remove <id>
  labels attach --type CAMPAIGN|CUSTOMER|AD_GROUP|AD_GROUP_CRITERION --resource <id> --label <id>
  labels detach (--type <t> --resource <id> --label <id>) | --association "customers/<cid>/campaignLabels/<rid>~<lid>"
  labels mutate --operations <json> (--dry-run | --confirm)    generic engine

Mutations (create/update/remove/attach/detach) use the propose-and-confirm workflow:
  1. run the command without --confirm: Google validates it (validateOnly) and you get
     change_items plus a checksum; nothing is committed
  2. rerun the exact same command with --confirm --checksum <checksum>

AD_GROUP_CRITERION resources use the composite id "<ad_group_id>~<criterion_id>".

flags:
  --customer <id> --login-customer-id <id> --json --full --timeout <s>
  --confirm --checksum <hex>

examples:
  google-ads-axi labels list
  google-ads-axi labels create --name "Q1 promo" --background-color "#1A73E8" --description "Spring push"
  google-ads-axi labels attach --type CAMPAIGN --resource 1234567890 --label 456
  google-ads-axi labels detach --association customers/1234567890/campaignLabels/1234567890~456
  google-ads-axi labels remove 456`;
const LIST_FLAGS = {
    ...COMMON_FLAGS,
    "name-contains": { type: "string" },
    status: { type: "string" },
    limit: { type: "string" },
};
const CREATE_FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    name: { type: "string" },
    "background-color": { type: "string" },
    description: { type: "string" },
    label: { type: "string" },
};
const ASSOCIATION_FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    type: { type: "string" },
    resource: { type: "string" },
    label: { type: "string" },
    association: { type: "string" },
};
const ASSOCIATION_TYPES = ["CAMPAIGN", "CUSTOMER", "AD_GROUP", "AD_GROUP_CRITERION"];
/** REST collection, request field names, and resource-name prefixes per association type. */
const ASSOCIATION_CONFIGS = {
    CAMPAIGN: { collection: "campaignLabels", resourceField: "campaign", resourcePrefix: "campaignLabels", entityPrefix: "campaigns", label: "Campaign" },
    CUSTOMER: { collection: "customerLabels", resourceField: "customer", resourcePrefix: "customerLabels", entityPrefix: "customers", label: "Customer" },
    AD_GROUP: { collection: "adGroupLabels", resourceField: "adGroup", resourcePrefix: "adGroupLabels", entityPrefix: "adGroups", label: "Ad Group" },
    AD_GROUP_CRITERION: {
        collection: "adGroupCriterionLabels",
        resourceField: "adGroupCriterion",
        resourcePrefix: "adGroupCriterionLabels",
        entityPrefix: "adGroupCriteria",
        label: "Ad Group Criterion",
    },
};
/** Subcommands this curated command owns; anything else is a generic catalog verb. */
export const OWNED = ["list", "create", "update", "remove", "attach", "detach"];
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
function resourceIdForType(type, raw) {
    const cleaned = raw.trim();
    if (type === "CUSTOMER")
        return validateNumericId(cleaned.replace(/-/g, ""), "resource");
    if (type === "AD_GROUP_CRITERION")
        return validateCompositeId(cleaned, "resource");
    return validateNumericId(cleaned, "resource");
}
function associationName(customerId, type, resourceId, labelId) {
    return `customers/${customerId}/${ASSOCIATION_CONFIGS[type].resourcePrefix}/${resourceId}~${labelId}`;
}
export async function labelsCommand(args, ctx) {
    const sub = args[0];
    if (isHelpArg(sub))
        return LABELS_HELP;
    if (!OWNED.includes(sub))
        return genericFallback(args, ctx, "labels");
    const commandPath = `google-ads-axi labels ${sub}`;
    if (sub === "list") {
        const { values, positionals } = parseFlags(args.slice(1), commandPath, LIST_FLAGS);
        forbidExtraPositionals(positionals, 0, commandPath);
        const view = viewOptions(values, ctx, commandPath);
        const limit = optionalInt(values, "limit", { min: 1, max: 10_000 }) ?? 100;
        const contains = requireString(values, "name-contains", commandPath);
        const status = oneOf(values, "status", ["ENABLED", "REMOVED", "PAUSED"], "Labels are ENABLED or REMOVED");
        requireAuth(ctx, commandPath);
        const customer = await customerFrom(values, ctx, commandPath);
        const where = [];
        if (status !== undefined)
            where.push(`label.status = '${status}'`);
        else
            where.push("label.status != 'REMOVED'");
        if (contains !== undefined)
            where.push(`label.name CONTAINS IGNORE CASE '${contains.replace(/'/g, "\\'")}'`);
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT label.id, label.name, label.status, label.text_label.background_color, label.text_label.description FROM label WHERE ${where.join(" AND ")} ORDER BY label.name LIMIT ${limit}`,
            maxRows: limit,
        });
        const rows = result.rows.map((row) => ({
            id: row["label.id"],
            name: row["label.name"],
            status: row["label.status"],
            color: row["label.text_label.background_color"],
            description: row["label.text_label.description"],
        }));
        const out = { count: rows.length };
        if (rows.length === 0) {
            out["result"] = "0 labels matched";
            out["help"] = [`Create one: \`google-ads-axi labels create --name "..."\``];
        }
        else {
            out["labels"] = stableRows(rows);
            out["help"] = [
                `Attach to a campaign: \`google-ads-axi labels attach --type CAMPAIGN --resource <campaign-id> --label ${rows[0]?.id}\``,
                `Rename: \`google-ads-axi labels update ${rows[0]?.id} --name "..."\``,
            ];
        }
        return renderResult(out, view.json);
    }
    if (sub === "create" || sub === "update" || sub === "remove") {
        const { values, positionals } = parseFlags(args.slice(1), commandPath, CREATE_FLAGS);
        const view = viewOptions(values, ctx, commandPath);
        const name = requireString(values, "name", commandPath);
        const color = requireString(values, "background-color", commandPath);
        const description = requireString(values, "description", commandPath);
        if (color !== undefined && !HEX_COLOR.test(color)) {
            throw new AxiError(`${commandPath}: --background-color must look like "#RRGGBB"`, "VALIDATION_ERROR");
        }
        let labelId;
        if (sub === "create") {
            forbidExtraPositionals(positionals, 0, commandPath);
            if (values["label"] !== undefined)
                throw new AxiError(`${commandPath}: --label is not valid for create`, "VALIDATION_ERROR");
            if (name === undefined)
                throw new AxiError(`${commandPath}: --name is required for create`, "VALIDATION_ERROR");
        }
        else {
            const rawId = positionals[0] ?? (typeof values["label"] === "string" ? values["label"] : undefined);
            if (rawId === undefined)
                throw new AxiError(`${commandPath}: <label-id> is required for ${sub}`, "VALIDATION_ERROR");
            forbidExtraPositionals(positionals, 1, commandPath);
            labelId = validateNumericId(rawId, "label-id");
            if (sub === "remove" && (name !== undefined || color !== undefined || description !== undefined)) {
                throw new AxiError(`${commandPath}: --name/--background-color/--description are not valid for remove`, "VALIDATION_ERROR");
            }
            if (sub === "update" && name === undefined && color === undefined && description === undefined) {
                throw new AxiError(`${commandPath}: at least one of --name, --background-color, --description is required`, "VALIDATION_ERROR");
            }
        }
        requireAuth(ctx, commandPath);
        if (values["confirm"] === true)
            requireWrite(ctx, commandPath, `${sub} label`);
        const customer = await customerFrom(values, ctx, commandPath);
        const operation = sub.toUpperCase();
        const target = labelId !== undefined ? `customers/${customer.id}/labels/${labelId}` : undefined;
        const payload = { tool: "manage_labels", operation, name, background_color: color, description, label_id: labelId };
        const items = buildChangeItems(operation, "Label", target ?? name ?? "", { "Label ID": labelId, "Resource Name": target, Name: name, "Background Color": color, Description: description }, view.full);
        let operationBody;
        if (sub === "create") {
            operationBody = { create: { name, textLabel: { ...(color !== undefined ? { backgroundColor: color } : {}), ...(description !== undefined ? { description } : {}) } } };
        }
        else if (sub === "update") {
            const mask = [];
            const update = { resourceName: target };
            const textLabel = {};
            if (name !== undefined) {
                update["name"] = name;
                mask.push("name");
            }
            if (color !== undefined) {
                textLabel["backgroundColor"] = color;
                mask.push("text_label.background_color");
            }
            if (description !== undefined) {
                textLabel["description"] = description;
                mask.push("text_label.description");
            }
            if (Object.keys(textLabel).length > 0)
                update["textLabel"] = textLabel;
            operationBody = { update, updateMask: mask.join(",") };
        }
        else {
            operationBody = { remove: target };
        }
        const path = `customers/${customer.id}/labels:mutate`;
        const call = (validateOnly) => ctx.client.request("POST", path, { operations: [operationBody], validateOnly }, callOptions(view, commandPath));
        return proposeAndConfirm({
            commandPath,
            customerId: customer.id,
            action: `${sub} label`,
            confirm: values["confirm"] === true,
            checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
            payload,
            items,
            validate: async () => {
                await call(true);
            },
            commit: async () => {
                const response = await call(false);
                const first = asRecords(asRecord(response.body)?.["results"])[0];
                const rn = typeof first?.["resourceName"] === "string" ? first["resourceName"] : target;
                const id = extractId(rn);
                return { label: { id: sub === "remove" ? (labelId ?? id) : id, resource_name: rn }, message: `Successfully ${sub === "create" ? "created" : sub === "update" ? "updated" : "removed"} label. ID: ${sub === "remove" ? labelId : id}` };
            },
            help: [`List labels: \`google-ads-axi labels list\``, `Attach it: \`google-ads-axi labels attach --type CAMPAIGN --resource <id> --label <label-id>\``],
            full: view.full,
        });
    }
    // attach / detach
    const { values, positionals } = parseFlags(args.slice(1), commandPath, ASSOCIATION_FLAGS);
    if (typeof values["type"] === "string")
        values["type"] = values["type"].trim().toUpperCase().replace(/-/g, "_");
    forbidExtraPositionals(positionals, 0, commandPath);
    const view = viewOptions(values, ctx, commandPath);
    const rawResource = requireString(values, "resource", commandPath);
    const rawLabel = requireString(values, "label", commandPath);
    const association = requireString(values, "association", commandPath);
    const action = sub === "attach" ? "attach" : "detach";
    // Required for attach; for detach it can be inferred from a full association resource name.
    let type = oneOf(values, "type", ASSOCIATION_TYPES, "Association types");
    if (type === undefined && action === "detach" && association !== undefined) {
        type = ASSOCIATION_TYPES.find((t) => ASSOCIATION_CONFIGS[t].resourcePrefix === association.split("/")[2]);
    }
    if (type === undefined)
        throw new AxiError(`${commandPath}: --type is required (${ASSOCIATION_TYPES.join("|")})`, "VALIDATION_ERROR");
    const config = ASSOCIATION_CONFIGS[type];
    requireAuth(ctx, commandPath);
    if (values["confirm"] === true)
        requireWrite(ctx, commandPath, `${action} ${type.toLowerCase()} label association`);
    const customer = await customerFrom(values, ctx, commandPath);
    let resourceId;
    let labelId;
    let resourceName;
    let labelResourceName;
    let target;
    if (type === "CUSTOMER" && rawResource === undefined && association === undefined)
        resourceId = customer.id;
    if (action === "attach") {
        if (resourceId === undefined && rawResource === undefined)
            throw new AxiError(`${commandPath}: --resource is required to attach a ${type} label association`, "VALIDATION_ERROR");
        if (rawLabel === undefined)
            throw new AxiError(`${commandPath}: --label is required to attach a label association`, "VALIDATION_ERROR");
        resourceId = resourceIdForType(type, resourceId ?? rawResource ?? "");
        labelId = validateNumericId(rawLabel, "label");
        resourceName = type === "CUSTOMER" ? `customers/${resourceId}` : `customers/${customer.id}/${config.entityPrefix}/${resourceId}`;
        labelResourceName = `customers/${customer.id}/labels/${labelId}`;
        target = associationName(customer.id, type, resourceId, labelId);
    }
    else {
        if (association !== undefined) {
            const expected = `customers/${customer.id}/${config.resourcePrefix}/`;
            if (!association.startsWith(expected)) {
                throw new AxiError(`${commandPath}: --association must start with '${expected}' (or pass --type with --resource and --label)`, "VALIDATION_ERROR");
            }
            target = association;
        }
        else {
            if (rawResource === undefined || rawLabel === undefined) {
                throw new AxiError(`${commandPath}: for detach pass --association <resource name> OR --type with --resource and --label`, "VALIDATION_ERROR");
            }
            resourceId = resourceIdForType(type, rawResource);
            labelId = validateNumericId(rawLabel, "label");
            target = associationName(customer.id, type, resourceId, labelId);
        }
    }
    const operation = action === "attach" ? "CREATE" : "REMOVE";
    const payload = {
        tool: "manage_label_associations",
        operation,
        association_type: type,
        resource_id: resourceId,
        label_id: labelId,
        association_resource_name: association,
        target_resource_name: target,
    };
    const items = buildChangeItems(operation, `${config.label} Label Association`, target, {
        "Association Type": type,
        Resource: resourceName,
        Label: labelResourceName,
        "Association Resource Name": target,
    });
    const operationBody = action === "attach" ? { create: { [config.resourceField]: resourceName, label: labelResourceName } } : { remove: target };
    const path = `customers/${customer.id}/${config.collection}:mutate`;
    const call = (validateOnly) => ctx.client.request("POST", path, { operations: [operationBody], validateOnly }, callOptions(view, commandPath));
    return proposeAndConfirm({
        commandPath,
        customerId: customer.id,
        action: `${action} ${type.toLowerCase()} label association`,
        confirm: values["confirm"] === true,
        checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
        payload,
        items,
        validate: async () => {
            await call(true);
        },
        commit: async () => {
            const response = await call(false);
            const first = asRecords(asRecord(response.body)?.["results"])[0];
            const rn = typeof first?.["resourceName"] === "string" ? first["resourceName"] : target;
            return { association: { id: extractId(rn), resource_name: rn }, message: `Successfully ${action === "attach" ? "created" : "removed"} ${type.toLowerCase()} label association. ID: ${extractId(rn)}` };
        },
        help: [`Labels: \`google-ads-axi labels list\``],
    });
}
