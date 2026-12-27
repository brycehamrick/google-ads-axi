import { readFileSync, statSync } from "node:fs";
import { AxiError } from "axi-sdk-js";
import { renderResult } from "../lib/output.js";
import { isHelpArg, oneOf, optionalInt, parseFlags, parseJsonFlag, requirePositional, requireString, splitCsv, splitPairs, } from "../lib/args.js";
import { requireAuth, requireWrite } from "../lib/auth.js";
import { cleanCustomerId, extractId } from "../lib/ids.js";
import { stableRows, truncateDeep } from "../lib/present.js";
import { buildChangeItems, proposeAndConfirm } from "../lib/propose.js";
import { COMMON_FLAGS, CONFIRM_FLAG, callOptions, customerFrom, viewOptions } from "../engine/flags.js";
import { runSearch } from "../engine/search.js";
import { genericFallback } from "../engine/curated.js";
import { resolveResource } from "../engine/catalog.js";
import { asRecord } from "../api/client.js";
export const ASSETS_HELP = `google-ads-axi assets - assets: browse, create typed assets, upload videos; mutate via the generic engine

usage:
  assets list [--type TEXT|IMAGE|YOUTUBE_VIDEO|SITELINK|...] [--name-contains <text>] [--limit <n>]
  assets get <id>
  assets create --type <TYPE> [--name "..."] [--final-urls a,b] [--final-mobile-urls a,b] [--tracking-url-template ...]
               [--final-url-suffix ...] [--url-custom-parameter k=v ...] + the type's fields:
                 TEXT                 --text "Headline"
                 IMAGE                --image-file /path/img.png | --image-data <base64|@file> --image-mime IMAGE_PNG|IMAGE_JPEG|IMAGE_GIF
                 YOUTUBE_VIDEO        --youtube-video-id <11 chars>
                 SITELINK             --sitelink-link-text "..." [--sitelink-description1 ...] [--sitelink-description2 ...] (needs --final-urls)
                 CALLOUT              --callout-text "..."
                 STRUCTURED_SNIPPET   --structured-snippet-header "Brands" --structured-snippet-values a,b,c
                 any other type       --extra '{"<type>Asset": {...}}' e.g. '{"leadFormAsset":{...}}'
  assets upload-video --title "..." --description "..." --file /path/video.mp4 [--privacy UNLISTED|PUBLIC|PRIVATE] [--channel <id>] [--wait]
  assets mutate --operations <json> (--dry-run | --confirm)        generic engine (update / remove / other assets)

create and upload-video use propose-and-confirm: run without --confirm to validate and get
a checksum; rerun the exact same command with --confirm --checksum <checksum> to commit.

examples:
  google-ads-axi assets list --type IMAGE --limit 20
  google-ads-axi assets create --type TEXT --name "Headline A" --text "Shop now"
  google-ads-axi assets create --type IMAGE --name "Logo" --image-file ./logo.png
  google-ads-axi assets create --type SITELINK --name "Store" --sitelink-link-text "Stores" --final-urls https://example.com/stores
  google-ads-axi assets create --type LEAD_FORM --name "Signup" --extra '{"leadFormAsset":{"headline":"Sign up","callToActionType":"SUBMIT","businessName":"Example"}}'
  google-ads-axi assets upload-video --title "Demo" --description "Product demo" --file ./demo.mp4 --wait`;
const LIST_FLAGS = {
    ...COMMON_FLAGS,
    type: { type: "string" },
    "name-contains": { type: "string" },
    limit: { type: "string" },
};
const CREATE_FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    type: { type: "string" },
    name: { type: "string" },
    "final-urls": { type: "string" },
    "final-mobile-urls": { type: "string" },
    "tracking-url-template": { type: "string" },
    "final-url-suffix": { type: "string" },
    "url-custom-parameter": { type: "string", multiple: true },
    text: { type: "string" },
    "image-file": { type: "string" },
    "image-data": { type: "string" },
    "image-mime": { type: "string" },
    "youtube-video-id": { type: "string" },
    "sitelink-link-text": { type: "string" },
    "sitelink-description1": { type: "string" },
    "sitelink-description2": { type: "string" },
    "callout-text": { type: "string" },
    "structured-snippet-header": { type: "string" },
    "structured-snippet-values": { type: "string" },
    extra: { type: "string" },
};
const VIDEO_FLAGS = {
    ...COMMON_FLAGS,
    ...CONFIRM_FLAG,
    title: { type: "string" },
    description: { type: "string" },
    file: { type: "string" },
    privacy: { type: "string" },
    channel: { type: "string" },
    wait: { type: "boolean" },
    "wait-seconds": { type: "string" },
};
/** Safety ceiling before reading local or base64 image data into memory (20 MB, as in the MCP). */
const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;
const EXTENSION_TO_MIME = { ".png": "IMAGE_PNG", ".jpg": "IMAGE_JPEG", ".jpeg": "IMAGE_JPEG", ".gif": "IMAGE_GIF" };
const VIDEO_EXTENSION_TO_MIME = {
    ".3gp": "video/3gpp",
    ".avi": "video/x-msvideo",
    ".flv": "video/x-flv",
    ".mkv": "video/x-matroska",
    ".mov": "video/quicktime",
    ".mp4": "video/mp4",
    ".mpeg": "video/mpeg",
    ".mpg": "video/mpeg",
    ".ogg": "video/ogg",
    ".webm": "video/webm",
    ".wmv": "video/x-ms-wmv",
};
const PRIVACY = ["UNLISTED", "PUBLIC", "PRIVATE"];
/** Asset types and the Asset sub-message field that carries their payload. */
export const ASSET_TYPES = {
    YOUTUBE_VIDEO: "youtubeVideoAsset",
    MEDIA_BUNDLE: "mediaBundleAsset",
    IMAGE: "imageAsset",
    TEXT: "textAsset",
    LEAD_FORM: "leadFormAsset",
    BOOK_ON_GOOGLE: "bookOnGoogleAsset",
    PROMOTION: "promotionAsset",
    CALLOUT: "calloutAsset",
    STRUCTURED_SNIPPET: "structuredSnippetAsset",
    SITELINK: "sitelinkAsset",
    PAGE_FEED: "pageFeedAsset",
    DYNAMIC_EDUCATION: "dynamicEducationAsset",
    MOBILE_APP: "mobileAppAsset",
    HOTEL_CALLOUT: "hotelCalloutAsset",
    CALL: "callAsset",
    PRICE: "priceAsset",
    CALL_TO_ACTION: "callToActionAsset",
    DYNAMIC_REAL_ESTATE: "dynamicRealEstateAsset",
    DYNAMIC_CUSTOM: "dynamicCustomAsset",
    DYNAMIC_HOTELS_AND_RENTALS: "dynamicHotelsAndRentalsAsset",
    DYNAMIC_FLIGHTS: "dynamicFlightsAsset",
    DYNAMIC_TRAVEL: "dynamicTravelAsset",
    DYNAMIC_LOCAL: "dynamicLocalAsset",
    DYNAMIC_JOBS: "dynamicJobsAsset",
    LOCATION: "locationAsset",
    HOTEL_PROPERTY: "hotelPropertyAsset",
    DEMAND_GEN_CAROUSEL_CARD: "demandGenCarouselCardAsset",
    BUSINESS_MESSAGE: "businessMessageAsset",
    APP_DEEP_LINK: "appDeepLinkAsset",
    YOUTUBE_VIDEO_LIST: "youtubeVideoListAsset",
};
/** Subcommands this curated command owns; anything else is a generic catalog verb. */
export const OWNED = ["list", "get", "create", "upload-video", "upload_video"];
function assetTypeOf(raw, commandPath) {
    if (raw === undefined)
        throw new AxiError(`${commandPath}: --type is required (${Object.keys(ASSET_TYPES).join(", ")})`, "VALIDATION_ERROR");
    const upper = raw.trim().toUpperCase().replace(/-/g, "_");
    if (ASSET_TYPES[upper] === undefined) {
        throw new AxiError(`${commandPath}: invalid --type '${raw}'. Must be one of: ${Object.keys(ASSET_TYPES).join(", ")}`, "VALIDATION_ERROR");
    }
    return upper;
}
function csv(values, name, commandPath) {
    const items = splitCsv(values[name]);
    if (items.length === 0)
        return undefined;
    for (const item of items) {
        if (/[\s,]/.test(item))
            throw new AxiError(`${commandPath}: --${name} entries must not contain whitespace or commas`, "VALIDATION_ERROR");
    }
    return items;
}
export async function assetsCommand(args, ctx) {
    const sub = args[0];
    if (isHelpArg(sub))
        return ASSETS_HELP;
    if (!OWNED.includes(sub))
        return genericFallback(args, ctx, "assets");
    const action = sub === "upload_video" ? "upload-video" : sub;
    const commandPath = `google-ads-axi assets ${action}`;
    if (action === "list") {
        const { values, positionals } = parseFlags(args.slice(1), commandPath, LIST_FLAGS);
        if (positionals.length > 0)
            throw new AxiError(`${commandPath}: unexpected argument: ${positionals.join(" ")}`, "VALIDATION_ERROR");
        const view = viewOptions(values, ctx, commandPath);
        const type = values["type"] !== undefined ? assetTypeOf(String(values["type"]), commandPath) : undefined;
        const contains = requireString(values, "name-contains", commandPath);
        const limit = optionalInt(values, "limit", { min: 1, max: 10_000 }) ?? 50;
        requireAuth(ctx, commandPath);
        const customer = await customerFrom(values, ctx, commandPath);
        const where = ["asset.status != 'REMOVED'"];
        if (type !== undefined)
            where.push(`asset.type = '${type}'`);
        if (contains !== undefined)
            where.push(`asset.name CONTAINS IGNORE CASE '${contains.replace(/'/g, "\\'")}'`);
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: `SELECT asset.id, asset.name, asset.type, asset.status, asset.source FROM asset WHERE ${where.join(" AND ")} ORDER BY asset.name LIMIT ${limit}`,
            maxRows: limit,
        });
        const rows = result.rows.map((row) => ({ id: row["asset.id"], name: row["asset.name"], type: row["asset.type"], status: row["asset.status"], source: row["asset.source"] }));
        const out = { count: rows.length };
        if (rows.length === 0) {
            out["result"] = `0 assets matched${type ? ` type ${type}` : ""}`;
            out["help"] = [`Create one: \`google-ads-axi assets create --type TEXT --text "..."\``];
        }
        else {
            out["assets"] = stableRows(rows);
            out["help"] = [`Details: \`google-ads-axi assets get ${rows[0]?.id}\``, `Upload a video: \`google-ads-axi assets upload-video --title "..." --description "..." --file <path>\``];
        }
        return renderResult(out, view.json);
    }
    if (action === "get") {
        const { values, positionals } = parseFlags(args.slice(1), commandPath, LIST_FLAGS);
        const rawId = requirePositional(positionals, 0, "id", commandPath);
        if (positionals.length > 1)
            throw new AxiError(`${commandPath}: unexpected argument: ${positionals.slice(1).join(" ")}`, "VALIDATION_ERROR");
        const id = cleanCustomerId(rawId);
        if (id.length === 0)
            throw new AxiError(`${commandPath}: <id> must contain digits`, "VALIDATION_ERROR");
        const view = viewOptions(values, ctx, commandPath);
        requireAuth(ctx, commandPath);
        const customer = await customerFrom(values, ctx, commandPath);
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId: customer.id,
            query: "SELECT asset.id, asset.name, asset.type, asset.status, asset.source, asset.resource_name, asset.final_urls, asset.tracking_url_template, asset.image_asset.mime_type, asset.image_asset.file_size, asset.text_asset.text, asset.youtube_video_asset.youtube_video_id, asset.sitelink_asset.link_text, asset.callout_asset.callout_text, asset.structured_snippet_asset.header FROM asset WHERE asset.id = " +
                id,
            maxRows: 1,
        });
        const row = result.rows[0];
        if (row === undefined)
            return renderResult({ result: `asset ${id} not found in customer ${customer.id}`, help: [`List assets: \`google-ads-axi assets list --customer ${customer.id}\``] }, view.json);
        const { value } = truncateDeep(row, 300, !view.full);
        return renderResult({ asset: value, help: [`Update / remove: \`google-ads-axi assets mutate --operations '[{"update":{"resourceName":"${row["asset.resource_name"] ?? ""},"name":"..."},"updateMask":"name"}]' --dry-run\``, `All fields: \`google-ads-axi fields asset\``] }, view.json);
    }
    if (action === "create") {
        const { values, positionals } = parseFlags(args.slice(1), commandPath, CREATE_FLAGS);
        if (positionals.length > 0)
            throw new AxiError(`${commandPath}: unexpected argument: ${positionals.join(" ")}`, "VALIDATION_ERROR");
        const view = viewOptions(values, ctx, commandPath);
        const type = assetTypeOf(typeof values["type"] === "string" ? values["type"] : undefined, commandPath);
        const name = requireString(values, "name", commandPath);
        const finalUrls = csv(values, "final-urls", commandPath);
        const finalMobileUrls = csv(values, "final-mobile-urls", commandPath);
        const trackingUrlTemplate = requireString(values, "tracking-url-template", commandPath);
        const finalUrlSuffix = requireString(values, "final-url-suffix", commandPath);
        const customParameters = splitPairs(values["url-custom-parameter"]).map((pair) => {
            const eq = pair.indexOf("=");
            if (eq <= 0)
                throw new AxiError(`${commandPath}: --url-custom-parameter entries must be key=value`, "VALIDATION_ERROR");
            return { key: pair.slice(0, eq).trim(), value: pair.slice(eq + 1).trim() };
        });
        for (const param of customParameters) {
            if (param.key.length === 0 || param.value.length === 0)
                throw new AxiError(`${commandPath}: --url-custom-parameter needs non-empty key and value`, "VALIDATION_ERROR");
        }
        const text = requireString(values, "text", commandPath);
        const imageFile = requireString(values, "image-file", commandPath);
        const imageDataRaw = requireString(values, "image-data", commandPath);
        const imageMime = requireString(values, "image-mime", commandPath)?.toUpperCase();
        const youtubeVideoId = requireString(values, "youtube-video-id", commandPath);
        const sitelinkText = requireString(values, "sitelink-link-text", commandPath);
        const sitelinkDescription1 = requireString(values, "sitelink-description1", commandPath);
        const sitelinkDescription2 = requireString(values, "sitelink-description2", commandPath);
        const calloutText = requireString(values, "callout-text", commandPath);
        const snippetHeader = requireString(values, "structured-snippet-header", commandPath);
        const snippetValues = splitCsv(values["structured-snippet-values"]);
        const extra = parseJsonFlag(values, "extra");
        // Type-specific validation (mirrors the MCP's _populate_sub_asset checks).
        const asset = {};
        if (name !== undefined)
            asset["name"] = name;
        if (finalUrls !== undefined)
            asset["finalUrls"] = finalUrls;
        if (finalMobileUrls !== undefined)
            asset["finalMobileUrls"] = finalMobileUrls;
        if (trackingUrlTemplate !== undefined)
            asset["trackingUrlTemplate"] = trackingUrlTemplate;
        if (finalUrlSuffix !== undefined)
            asset["finalUrlSuffix"] = finalUrlSuffix;
        if (customParameters.length > 0)
            asset["urlCustomParameters"] = customParameters;
        let imageBytes;
        let resolvedMime;
        let imageData;
        if (type === "TEXT") {
            if (text === undefined)
                throw new AxiError(`${commandPath}: --text is required when --type is TEXT`, "VALIDATION_ERROR");
            asset["textAsset"] = { text };
        }
        else if (type === "IMAGE") {
            if ((imageFile !== undefined) === (imageDataRaw !== undefined))
                throw new AxiError(`${commandPath}: pass either --image-file or --image-data, not both`, "VALIDATION_ERROR");
            if (imageFile !== undefined) {
                const ext = imageFile.toLowerCase().slice(imageFile.lastIndexOf("."));
                const mime = EXTENSION_TO_MIME[ext];
                if (mime === undefined)
                    throw new AxiError(`${commandPath}: image extension '${ext}' is unsupported; use png, jpg, jpeg, or gif`, "VALIDATION_ERROR");
                let size;
                try {
                    size = statSync(imageFile).size;
                }
                catch (error) {
                    throw new AxiError(`${commandPath}: cannot read image file '${imageFile}': ${error instanceof Error ? error.message : String(error)}`, "VALIDATION_ERROR");
                }
                if (size > MAX_IMAGE_SIZE_BYTES)
                    throw new AxiError(`${commandPath}: image file exceeds the ${MAX_IMAGE_SIZE_BYTES} byte limit`, "VALIDATION_ERROR");
                imageBytes = new Uint8Array(readFileSync(imageFile));
                imageData = Buffer.from(imageBytes).toString("base64");
                resolvedMime = mime;
            }
            else if (imageDataRaw !== undefined) {
                if (imageMime === undefined)
                    throw new AxiError(`${commandPath}: --image-mime is required with --image-data (IMAGE_PNG, IMAGE_JPEG, IMAGE_GIF)`, "VALIDATION_ERROR");
                if (!["IMAGE_PNG", "IMAGE_JPEG", "IMAGE_GIF"].includes(imageMime))
                    throw new AxiError(`${commandPath}: invalid --image-mime '${imageMime}'`, "VALIDATION_ERROR");
                imageData = imageDataRaw.startsWith("@") ? readFileSync(imageDataRaw.slice(1), "utf8").trim() : imageDataRaw;
                try {
                    imageBytes = new Uint8Array(Buffer.from(imageData, "base64"));
                }
                catch (error) {
                    throw new AxiError(`${commandPath}: cannot decode --image-data as base64: ${error instanceof Error ? error.message : String(error)}`, "VALIDATION_ERROR");
                }
                if (imageBytes.length === 0)
                    throw new AxiError(`${commandPath}: --image-data decoded to 0 bytes`, "VALIDATION_ERROR");
                if (imageBytes.length > MAX_IMAGE_SIZE_BYTES)
                    throw new AxiError(`${commandPath}: decoded image exceeds the ${MAX_IMAGE_SIZE_BYTES} byte limit`, "VALIDATION_ERROR");
                resolvedMime = imageMime;
            }
            else {
                throw new AxiError(`${commandPath}: --image-file or --image-data is required when --type is IMAGE`, "VALIDATION_ERROR");
            }
            asset["imageAsset"] = { data: imageData, mimeType: resolvedMime };
        }
        else if (type === "YOUTUBE_VIDEO") {
            if (youtubeVideoId === undefined)
                throw new AxiError(`${commandPath}: --youtube-video-id is required when --type is YOUTUBE_VIDEO`, "VALIDATION_ERROR");
            if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeVideoId))
                throw new AxiError(`${commandPath}: --youtube-video-id must be an 11-character YouTube video id`, "VALIDATION_ERROR");
            asset["youtubeVideoAsset"] = { youtubeVideoId };
        }
        else if (type === "SITELINK") {
            if (sitelinkText === undefined)
                throw new AxiError(`${commandPath}: --sitelink-link-text is required when --type is SITELINK`, "VALIDATION_ERROR");
            if (finalUrls === undefined)
                throw new AxiError(`${commandPath}: --final-urls is required when --type is SITELINK`, "VALIDATION_ERROR");
            asset["sitelinkAsset"] = { linkText: sitelinkText, ...(sitelinkDescription1 !== undefined ? { description1: sitelinkDescription1 } : {}), ...(sitelinkDescription2 !== undefined ? { description2: sitelinkDescription2 } : {}) };
        }
        else if (type === "CALLOUT") {
            if (calloutText === undefined)
                throw new AxiError(`${commandPath}: --callout-text is required when --type is CALLOUT`, "VALIDATION_ERROR");
            asset["calloutAsset"] = { calloutText };
        }
        else if (type === "STRUCTURED_SNIPPET") {
            if (snippetHeader === undefined)
                throw new AxiError(`${commandPath}: --structured-snippet-header is required when --type is STRUCTURED_SNIPPET`, "VALIDATION_ERROR");
            if (snippetValues.length === 0)
                throw new AxiError(`${commandPath}: --structured-snippet-values is required when --type is STRUCTURED_SNIPPET`, "VALIDATION_ERROR");
            asset["structuredSnippetAsset"] = { header: snippetHeader.toUpperCase(), values: snippetValues };
        }
        else {
            if (extra === undefined)
                throw new AxiError(`${commandPath}: --extra is required when --type is ${type} (the ${ASSET_TYPES[type]} sub-asset fields as JSON)`, "VALIDATION_ERROR", [`Example: --extra '{"${ASSET_TYPES[type]}":{...}}'`, "Reference: https://developers.google.com/google-ads/api/rest/reference/rest/v26/customers.assets"]);
            const field = ASSET_TYPES[type] ?? "";
            // Accept either the REST shape (`{"leadFormAsset": {...}}`) or the sub-asset fields alone (`{"headline": ...}`).
            const keys = Object.keys(extra);
            asset[field] = keys.length === 1 && keys[0] === field ? extra[field] : extra;
        }
        requireAuth(ctx, commandPath);
        if (values["confirm"] === true)
            requireWrite(ctx, commandPath, `create a ${type} asset`);
        const customer = await customerFrom(values, ctx, commandPath);
        const payload = {
            tool: "create_asset",
            operation: "CREATE",
            asset_type: type,
            name,
            final_urls: finalUrls,
            final_mobile_urls: finalMobileUrls,
            tracking_url_template: trackingUrlTemplate,
            final_url_suffix: finalUrlSuffix,
            url_custom_parameters: customParameters.length > 0 ? customParameters : null,
            text_asset_text: text,
            image_asset_path: imageFile,
            image_asset_data: imageData,
            image_asset_mime_type: resolvedMime,
            image_bytes: imageBytes ?? null,
            youtube_video_id: youtubeVideoId,
            sitelink_link_text: sitelinkText,
            sitelink_description1: sitelinkDescription1,
            sitelink_description2: sitelinkDescription2,
            callout_text: calloutText,
            structured_snippet_header: snippetHeader,
            structured_snippet_values: snippetValues.length > 0 ? snippetValues : null,
            extra_params: extra ?? null,
        };
        const items = buildChangeItems("CREATE", `Asset (${type})`, name ?? type, {
            "Asset Type": type,
            Name: name,
            Text: text,
            "Image Path": imageFile,
            "Image MIME Type": resolvedMime,
            "Image Size (bytes)": imageBytes?.length,
            "YouTube Video ID": youtubeVideoId,
            "Sitelink Text": sitelinkText,
            "Sitelink Description 1": sitelinkDescription1,
            "Sitelink Description 2": sitelinkDescription2,
            "Callout Text": calloutText,
            "Structured Snippet Header": snippetHeader,
            "Structured Snippet Values": snippetValues.length > 0 ? snippetValues : undefined,
            "Final URLs": finalUrls,
            "Final Mobile URLs": finalMobileUrls,
            "Tracking URL Template": trackingUrlTemplate,
            "Final URL Suffix": finalUrlSuffix,
            "URL Custom Parameters": customParameters.length > 0 ? customParameters : undefined,
            "Extra Parameters": extra,
        });
        const path = `customers/${customer.id}/assets:mutate`;
        const call = (validateOnly) => ctx.client.request("POST", path, { operations: [{ create: asset }], validateOnly }, callOptions(view, commandPath));
        return proposeAndConfirm({
            commandPath,
            customerId: customer.id,
            action: "create asset",
            confirm: values["confirm"] === true,
            checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
            payload,
            items,
            full: view.full,
            validate: async () => {
                await call(true);
            },
            commit: async () => {
                const response = await call(false);
                const body = asRecord(response.body);
                const results = Array.isArray(body?.["results"]) ? body["results"] : [];
                const rn = typeof results[0]?.["resourceName"] === "string" ? results[0]["resourceName"] : "";
                return { asset: { id: extractId(rn), resource_name: rn }, message: `Successfully created asset. ID: ${extractId(rn)}` };
            },
            help: [`Assets: \`google-ads-axi assets list --type ${type}\``, `Attach to a campaign: \`google-ads-axi campaignAssets mutate --operations '[{"create":{"campaign":"customers/${customer.id}/campaigns/<id>","asset":"<resource_name>","fieldType":"<FIELD_TYPE>"}}]' --dry-run\``],
        });
    }
    // upload-video
    const { values } = parseFlags(args.slice(1), commandPath, VIDEO_FLAGS);
    const view = viewOptions(values, ctx, commandPath);
    const title = requireString(values, "title", commandPath);
    const description = requireString(values, "description", commandPath);
    const file = requireString(values, "file", commandPath);
    const privacy = oneOf(values, "privacy", PRIVACY, "PUBLIC is only allowed for brand channels") ?? "UNLISTED";
    const channel = requireString(values, "channel", commandPath);
    const wait = values["wait"] === true;
    const waitSeconds = optionalInt(values, "wait-seconds", { min: 10, max: 3600 }) ?? 300;
    if (title === undefined)
        throw new AxiError(`${commandPath}: --title is required (max 100 characters)`, "VALIDATION_ERROR");
    if (title.length > 100)
        throw new AxiError(`${commandPath}: --title must not exceed 100 characters`, "VALIDATION_ERROR");
    if (description === undefined)
        throw new AxiError(`${commandPath}: --description is required (max 5000 characters)`, "VALIDATION_ERROR");
    if (description.length > 5000)
        throw new AxiError(`${commandPath}: --description must not exceed 5000 characters`, "VALIDATION_ERROR");
    if (file === undefined)
        throw new AxiError(`${commandPath}: --file <path> is required`, "VALIDATION_ERROR");
    const ext = file.toLowerCase().slice(file.toLowerCase().lastIndexOf("."));
    const contentType = VIDEO_EXTENSION_TO_MIME[ext];
    if (contentType === undefined)
        throw new AxiError(`${commandPath}: unsupported video extension '${ext}'; must be one of ${Object.keys(VIDEO_EXTENSION_TO_MIME).sort().join(", ")}`, "VALIDATION_ERROR");
    let fileStat;
    try {
        const stat = statSync(file, { bigint: true });
        fileStat = { size: Number(stat.size), mtimeNs: stat.mtimeNs.toString() };
    }
    catch (error) {
        throw new AxiError(`${commandPath}: video file '${file}' is not readable: ${error instanceof Error ? error.message : String(error)}`, "VALIDATION_ERROR");
    }
    const upload = resolveResource("youTubeVideoUploads")?.methods.find((m) => m.media !== undefined);
    const maxBytes = upload?.media?.maxBytes ?? 5_368_709_120;
    if (fileStat.size > maxBytes)
        throw new AxiError(`${commandPath}: video exceeds the ${Math.round(maxBytes / 1024 / 1024 / 1024)} GB upload limit`, "VALIDATION_ERROR");
    const sessionPath = (upload?.media?.resumable ?? "/resumable/upload/v26/customers/{+customerId}/youTubeVideoUploads:create").replace(/^\/+/, "").replace("{+customerId}", "{customerId}");
    requireAuth(ctx, commandPath);
    if (values["confirm"] === true)
        requireWrite(ctx, commandPath, "upload a video to YouTube via Google Ads");
    const customer = await customerFrom(values, ctx, commandPath);
    const finalPath = sessionPath.replace("{customerId}", customer.id);
    // Bind file size and mtime into the payload to prevent swaps between proposal and commit without hashing GBs.
    const payload = {
        tool: "upload_video_asset",
        operation: "CREATE",
        video_title: title,
        video_description: description,
        video_path: file,
        video_size_bytes: fileStat.size,
        video_mtime_ns: fileStat.mtimeNs,
        video_privacy: privacy,
        youtube_channel_id: channel,
    };
    const items = buildChangeItems("CREATE", "YouTube Video Upload", title, {
        "Video Title": title,
        "Video Description": description,
        "Video Path": file,
        "Video Size (bytes)": fileStat.size,
        "Video Privacy": privacy,
        "YouTube Channel ID": channel,
    });
    const metadata = { youTubeVideoUpload: { videoTitle: title, videoDescription: description, videoPrivacy: privacy, ...(channel !== undefined ? { channelId: channel } : {}) } };
    return proposeAndConfirm({
        commandPath,
        customerId: customer.id,
        action: "upload video",
        confirm: values["confirm"] === true,
        checksum: typeof values["checksum"] === "string" ? values["checksum"] : undefined,
        payload,
        items,
        full: view.full,
        commit: async () => {
            const response = await ctx.client.upload(finalPath, metadata, { path: file, size: fileStat.size, contentType }, { ...callOptions(view, commandPath), timeoutMs: Math.max(view.timeoutMs, 10 * 60_000) });
            const body = asRecord(response.body);
            const rn = typeof body?.["resourceName"] === "string" ? body["resourceName"] : "";
            const result = { youtube_video_upload: { id: extractId(rn), resource_name: rn }, message: `Successfully uploaded video to Google Ads. ID: ${extractId(rn)}` };
            if (wait) {
                result["youtube_video_upload"] = { ...(result["youtube_video_upload"] ?? {}), ...(await waitForVideo(ctx, customer.id, rn, waitSeconds * 1000, view, commandPath)) };
            }
            return result;
        },
        help: [
            wait ? "Poll again: `google-ads-axi search --resource you_tube_video_upload --fields you_tube_video_upload.video_id,you_tube_video_upload.state --where \"you_tube_video_upload.resource_name = '<resource_name>'\"`" : "Processing takes minutes: check status with `google-ads-axi search --resource you_tube_video_upload --fields you_tube_video_upload.video_id,you_tube_video_upload.state --where \"you_tube_video_upload.resource_name = '<resource_name>'\"` (or rerun with --wait)",
            "Use it in an ad once PROCESSED: `google-ads-axi assets create --type YOUTUBE_VIDEO --youtube-video-id <video_id>`",
        ],
    });
}
/** Poll you_tube_video_upload until processing finishes or the deadline passes. */
async function waitForVideo(ctx, customerId, resourceName, maxMs, view, commandPath) {
    const deadline = Date.now() + maxMs;
    let last = {};
    for (;;) {
        const result = await runSearch(ctx, {
            ...callOptions(view, commandPath),
            customerId,
            query: `SELECT you_tube_video_upload.resource_name, you_tube_video_upload.video_id, you_tube_video_upload.state FROM you_tube_video_upload WHERE you_tube_video_upload.resource_name = '${resourceName}'`,
            maxRows: 1,
        });
        last = result.rows[0] ?? {};
        const state = String(last["you_tube_video_upload.state"] ?? "");
        if (["PROCESSED", "FAILED", "REJECTED", "UNAVAILABLE"].includes(state))
            break;
        if (Date.now() >= deadline)
            break;
        await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
    const state = String(last["you_tube_video_upload.state"] ?? "UNKNOWN");
    return { state, video_id: last["you_tube_video_upload.video_id"], ...(state === "PROCESSED" ? {} : { note: state === "UNKNOWN" ? "upload not visible yet" : `still ${state.toLowerCase()} after ${Math.round(maxMs / 1000)}s; poll again later` }) };
}
