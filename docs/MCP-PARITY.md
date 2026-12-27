# Parity with `google-ads-mcp`

`google-ads-axi` is a complete port of the `google-ads-mcp` server
(`~/src/google-ads-mcp`, package `ads_mcp`): every tool, every resource, and
the same authentication methods. This document maps each MCP surface to its
CLI command and notes where the CLI deliberately adds to it.

Conventions: `<cid>` is the customer id, `<lid>` a label id. Curated
mutations keep the MCP's propose-and-confirm protocol (run once to validate
and get a `checksum`, rerun with `--confirm --checksum <hex>`).

## Tools

| MCP tool | CLI command | Notes |
|---|---|---|
| `list_accessible_customers()` | `customers list` | Same `ListAccessibleCustomers` call; ids printed bare, resource names with `--json`. Falls back to `customers listAccessibleCustomers` through the generic engine. |
| `search(customer_id, fields, resource, conditions, orderings, limit, login_customer_id)` | `search --resource <r> --fields a,b --where "..." --order-by "..." --limit n` | Same structured GAQL: comma-joined SELECT, `WHERE` joined with ` AND `, `PARAMETERS omit_unselected_resource_names=true` (`--no-omit-unselected` drops it), `SearchStream`. `--query "<raw GAQL>"` is the CLI extra for anything the structured form cannot express (parameters, `change_event` ranges). |
| `get_resource_metadata(resource_name, login_customer_id)` | `fields <resource>` | Same two metadata queries (`category = 'ATTRIBUTE'` + `selectable_with CONTAINS ANY`), same category fallback when the filter is rejected, same pagination. `fields resources`, `fields get <name>`, `fields search --query` and `--describe` are extras over `GoogleAdsFieldService`. |
| `create_asset(customer_id, asset_type, name?, text_asset_text?, image_asset_path? / image_asset_data?, image_asset_mime_type?, youtube_video_id?, sitelink_link_text?, sitelink_description1/2?, callout_text?, structured_snippet_header/values?, final_urls?, final_mobile_urls?, tracking_url_template?, final_url_suffix?, url_custom_parameters?, ...)` | `assets create --type <T> [...]` | Same typed flags (`--text`, `--image-file` / `--image-data`, `--image-mime`, `--youtube-video-id`, `--sitelink-link-text`, `--sitelink-description1/2`, `--callout-text`, `--structured-snippet-header/--structured-snippet-values`, `--final-urls`, `--final-mobile-urls`, `--tracking-url-template`, `--final-url-suffix`, `--url-custom-parameter k=v`), same 30-value `AssetType` enum, same per-type required-field errors, same 20 MB image ceiling and PNG/JPEG/GIF mime detection, same `validateOnly` proposal + checksum. `--extra '{"<type>Asset": {...}}'` covers the remaining sub-asset types. |
| `upload_video_asset(customer_id, file_path, video_title, video_description, video_privacy?, youtube_channel_id?, wait_for_processing?, wait_seconds?, ...)` | `assets upload-video --title "..." --description "..." --file <path> [--privacy] [--channel] [--wait] [--wait-seconds n]` | Same resumable upload (`youTubeVideoUploads:create`), same title (<= 100) / description / privacy validation, same file binding: size and mtime are part of the checksum, so a changed file needs a new proposal. No server-side validation exists for uploads (MCP parity); `--wait` polls `you_tube_video_upload` until `PROCESSED`. |
| `manage_labels(customer_id, operation: CREATE\|UPDATE\|REMOVE, name?, background_color?, description?, label_id?)` | `labels create --name ... [--background-color ...] [--description ...]`, `labels update <id> [...]`, `labels remove <id>` | Same change items (`Name`, `Background Color`, `Description`, `Label ID`), same `text_label.background_color` / `text_label.description` update mask, same checksum formula (`computeChecksum(customerId, {tool: "manage_labels", ...})`). |
| `manage_label_associations(customer_id, operation: ATTACH\|DETACH, type: CAMPAIGN\|CUSTOMER\|AD_GROUP\|AD_GROUP_CRITERION, resource_id?, label_id?, association_resource_name?)` | `labels attach --type <T> --resource <id> --label <id>`, `labels detach (--type <T> --resource <id> --label <id>) \| --association <name>` | Same four association types, same `<resource>~<label>` composite ids and `adGroupCriteria/<ad_group>~<criterion>` resource names, same refusal to infer a type for a mismatched association name. |
| `manage_negative_keywords(customer_id, level: CAMPAIGN\|AD_GROUP\|SHARED_SET, operation: ADD\|REMOVE, target_id?, keywords? / keywords_json?, keyword_texts? / match_types?, criterion_ids? / resource_names?, ...)` | `negative-keywords list / add / remove --level <L> --target <id>` | Same guardrails in `change_items`: single-word BROAD warning, positive-keyword conflict check (campaign, ad group, and every ENABLED campaign attached to the shared set), shared-set type verification, blast radius, and the fail-closed "targets must be negative keywords" check on REMOVE. `--keyword "MATCH:text"` (repeatable) or `--keywords <json\|@file>`; `--remove <id>` or `--resource-names`. |
| `manage_shared_negative_sets(customer_id, operation: CREATE\|UPDATE\|REMOVE\|ATTACH_TO_CAMPAIGNS\|DETACH_FROM_CAMPAIGNS\|ATTACH_TO_ACCOUNT\|DETACH_FROM_ACCOUNT, ...)` | `shared-sets create`, `rename`, `remove`, `attach --campaigns`, `detach --campaigns`, `attach-account`, `detach-account` | Same three negative set types only, same "in use" warning, per-set blast radius, attach-time keyword-conflict check, account-level routing to `customerNegativeCriteria` (`negativeKeywordList` / `placementList`), and re-verification of the set before commit. |

The MCP's generic helpers (`_criteria_helpers.py`, `propose_and_confirm.py`)
map to `src/engine/guardrails.ts`, `src/lib/checksum.ts`, and
`src/lib/propose.ts`.

## Resources

| MCP resource | CLI command | Notes |
|---|---|---|
| `resource://metrics` | `reference metrics [--search <text>] [--limit n] [--full]` | Same source (`developers.google.com/.../metrics.md.txt`); parsed into rows instead of a raw markdown dump. |
| `resource://segments` | `reference segments [...]` | Same source (`segments.md.txt`). |
| `resource://release-notes` | `reference release-notes [--version vX.Y] [--limit n]` | Same source (`release-notes.md.txt`), parsed into a release table or one release's feature rows. |
| `resource://discovery-document` | `discovery [--json] [--full]` | Same live discovery document; the default view summarises it and compares it with the bundled catalog revision. |

No credentials are needed for any of these, in either tool.

## Authentication

| MCP method | CLI equivalent |
|---|---|
| Application Default Credentials: `GOOGLE_APPLICATION_CREDENTIALS` (service account or authorized user key) or any ADC source, via `google.auth.default(scopes=[GoogleAds])` | `GOOGLE_APPLICATION_CREDENTIALS` / ADC through `google-auth-library` with the same `https://www.googleapis.com/auth/adwords` scope. |
| Remote OAuth (FastMCP HTTP mode with `GOOGLE_ADS_MCP_OAUTH_CLIENT_ID` / `_SECRET`; the server receives the user's access token) | `GOOGLE_ADS_ACCESS_TOKEN=<token>` accepts any pre-minted OAuth or ADC token. An interactive `auth login` (user OAuth flow) is **not implemented yet**; mint a token with `gcloud auth application-default print-access-token --scopes=https://www.googleapis.com/auth/adwords` in the meantime. |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | `GOOGLE_ADS_DEVELOPER_TOKEN` - **optional** since Google sunset developer tokens on 2026-09-09 (sent when set, ignored by the API). The MCP's `utils.py` still requires it. API access (Test / Explorer / Basic / Standard) is granted per Google Cloud project of the credentials. |
| `GOOGLE_ADS_LOGIN_CUSTOMER_ID` | `GOOGLE_ADS_LOGIN_CUSTOMER_ID` or `--login-customer-id`. |

Extras: `GOOGLE_ADS_CUSTOMER_ID` / `--customer` (the MCP takes `customer_id` per call; the CLI falls back to auto-detect when exactly one account is accessible), `--linked-customer-id`, `GOOGLE_ADS_READ_ONLY`, `GOOGLE_ADS_API_URL`, `GOOGLE_ADS_TIMEOUT_MS`.

## Beyond the MCP

Everything above is reachable through a CLI whose generic engine exposes every
Google Ads API v26 REST method (101 resources, 177 methods; see
[API-COVERAGE.md](API-COVERAGE.md)): `google-ads-axi <resource> <verb>` with
`--body` / `--set` / `--operations`, `--dry-run` (validateOnly) and
`--confirm`, plus `api get|post|patch|delete` as the raw escape hatch.
