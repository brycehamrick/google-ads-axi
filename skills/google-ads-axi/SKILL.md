---
name: google-ads-axi
description: "Use google-ads-axi for Google Ads tasks - running GAQL searches and reports (campaigns, ad groups, keywords, metrics, change_event), looking up selectable fields, listing accessible accounts and accounts under a manager, browsing campaigns and assets, creating typed assets and uploading videos, managing labels, adding or removing negative keywords and shared negative sets with guardrails, uploading conversions, and reaching every other Google Ads API v26 REST resource through a catalog-driven generic engine with --dry-run / --confirm safety - instead of calling the Google Ads REST API, writing Python or gRPC client scripts, or guessing field names."
---

# google-ads-axi

Agent-ergonomic CLI over the Google Ads API v26 REST interface. TOON output,
flat result rows, truncation with `--full`, structured errors, and `help[]`
next steps on every result. Every REST resource and method is covered; the
common workflows have friendlier commands with guardrails.

## When to use

- Pull numbers / list anything queryable → `google-ads-axi search --resource campaign --fields campaign.id,campaign.name,metrics.clicks,metrics.cost_micros --where "segments.date DURING LAST_7_DAYS" --order-by "metrics.cost_micros DESC" --limit 10`
  (also `--query "<raw GAQL>"`, `--period`-free date filters in `--where`, `--max-rows`,
  `--page-token`, `--total`, `--validate`, `--json`). Rows come back flat
  (`campaign.id`, `metrics.clicks`); int64 strings are numbers. Aliases: `google-ads-axi query`, `google-ads-axi gaql`.
- Know which fields exist before querying → `google-ads-axi fields campaign`,
  `google-ads-axi fields ad_group --describe`, `google-ads-axi fields get metrics.conversions_value`,
  `google-ads-axi fields resources`, `google-ads-axi fields search --query "SELECT name WHERE name LIKE 'segments.%'"`.
  Never guess field names. Alias: `google-ads-axi google-ads-fields`, `google-ads-axi field`.
- Reference documentation (no credentials) → `google-ads-axi reference metrics --search conversion`,
  `google-ads-axi reference segments`, `google-ads-axi reference release-notes [--version v26]`.
  Aliases: `google-ads-axi refs`, `google-ads-axi docs`, `google-ads-axi release-notes`.
- Which account am I in / which exist → `google-ads-axi customers list`,
  `google-ads-axi customers get 1234567890`, `google-ads-axi customers clients --customer <manager-id> [--level all]`.
  Alias: `google-ads-axi customer`.
- Campaigns → `google-ads-axi campaigns list --status ENABLED --metrics --period LAST_30_DAYS --limit 20`,
  `google-ads-axi campaigns get 1234567890 --metrics`, `campaigns list --channel PERFORMANCE_MAX`.
  Writes go through the generic engine: `google-ads-axi campaigns mutate --operations @ops.json --dry-run`
  then `--confirm`. Alias: `google-ads-axi campaign`.
- Assets → `google-ads-axi assets list --type IMAGE`, `google-ads-axi assets get <id>`,
  `google-ads-axi assets create --type TEXT --name "Headline A" --text "Shop now"`,
  `assets create --type IMAGE --image-file ./logo.png`, `assets create --type SITELINK --sitelink-link-text "Stores" --final-urls https://example.com`,
  `assets create --type LEAD_FORM --extra '{"leadFormAsset":{...}}'`,
  `google-ads-axi assets upload-video --title "Demo" --description "..." --file ./demo.mp4 --wait`
  (resumable upload, waits for PROCESSSED). Alias: `google-ads-axi asset`.
- Labels → `google-ads-axi labels list`, `labels create --name "Q1 promo" --background-color "#1A73E8"`,
  `labels update <id> --name "..."`, `labels remove <id>`, `labels attach --type CAMPAIGN --resource <id> --label <id>`,
  `labels detach --association customers/<cid>/campaignLabels/<rid>~<lid>`. Alias: `google-ads-axi label`.
- Negative keywords (campaign / ad group / shared set, with guardrails) →
  `google-ads-axi negative-keywords list --level CAMPAIGN --target 1234567890`,
  `google-ads-axi negative-keywords add --level CAMPAIGN --target 1234567890 --keyword "PHRASE:free shipping" --keyword "EXACT:cheap"`,
  `negative-keywords add --level AD_GROUP --target 456 --keywords @negatives.json`,
  `negative-keywords remove --level SHARED_SET --resource-names customers/<cid>/sharedCriteria/555~789`.
  The proposal warns about single-word BROAD negatives, conflicts with active positive keywords, and
  the ENABLED campaigns a shared set touches; remove verifies targets are negatives first.
  Aliases: `google-ads-axi negatives`, `google-ads-axi negative-keyword`, `google-ads-axi negativeKeywords`,
  `google-ads-axi negative_keywords`, `google-ads-axi negative-keywords-add`.
- Shared negative sets → `google-ads-axi shared-sets list`, `shared-sets create --name "Competitor terms" --type NEGATIVE_KEYWORDS`,
  `shared-sets rename <id> --name "..."`, `shared-sets remove <id>`, `shared-sets attach <id> --campaigns <id,id>`,
  `shared-sets detach <id> --campaigns <id>`, `shared-sets attach-account <id>`, `shared-sets detach-account <id>`.
  Aliases: `google-ads-axi negative-sets`, `google-ads-axi shared-set`, `google-ads-axi sharedsets`,
  `google-ads-axi sharedNegativeSets`, `google-ads-axi shared_negative_sets`, `google-ads-axi shared-negative-sets`.
- Anything else (ad groups, ad group ads, keywords, budgets, bidding strategies, conversions,
  conversion uploads, recommendation subscribe, batch jobs, experiments, asset groups, audiences,
  offline user data, invoices, keyword plans, ...) → `google-ads-axi resources` lists every resource, then
  `google-ads-axi <resource> <verb>`; `google-ads-axi <resource> --help` lists verbs and request fields,
  `google-ads-axi <resource> <verb> --help` shows one verb's fields and reference link. Resources
  without a `list`/`get` verb (ad groups, keywords, conversion actions, ...) are read with
  `google-ads-axi search --resource ad_group ...`; the REST verbs are mostly writes and actions. Examples:
  `google-ads-axi adGroups mutate --operations @ops.json --dry-run`,
  `google-ads-axi campaignBudgets mutate --operations @ops.json --dry-run`,
  `google-ads-axi campaignDrafts promote 42 --confirm`, `google-ads-axi experiments graduateExperiment 7 --confirm`,
  `google-ads-axi customers uploadClickConversions --body '{"conversions":[...]}' --confirm`,
  `google-ads-axi recommendations apply --body @rec.json --confirm`, `google-ads-axi batchJobs run <id> --confirm`,
  `google-ads-axi batchJobs listResults <id>`, `google-ads-axi offlineUserDataJobs create --body @job.json --confirm`.
  Mutations: `--operations <json>|@file` (or `--body`, `--set k=v`); ids may be bare or full resource names.
- Raw REST when a shape is not modelled → `google-ads-axi api get|post|patch|delete <path> [--body <json>] [--query k=v]`
  (writes need `--confirm`).
- API surface / catalog drift (no credentials) → `google-ads-axi discovery [--json]`.
- Ambient session context → `google-ads-axi setup hooks|status|remove` installs the home dashboard as a
  session-start hook (Claude Code / Codex / OpenCode).

## Auth

`GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json` (or any Application Default
Credentials); add the service account's email as a user on the Google Ads account. API access is
granted per Google Cloud project (Test by default; apply for Explorer / Basic for production
accounts at https://console.cloud.google.com/google/ads-apis/overview). `GOOGLE_ADS_DEVELOPER_TOKEN`
is optional legacy (developer tokens were sunset on 2026-09-09; ignored when sent).
`GOOGLE_ADS_ACCESS_TOKEN` accepts a pre-minted OAuth token instead.
Customer: `--customer <id>`, else `GOOGLE_ADS_CUSTOMER_ID`, else auto when the credentials see
exactly one account. `--login-customer-id <id>` (or `GOOGLE_ADS_LOGIN_CUSTOMER_ID`) when acting
through a manager; `--linked-customer-id` for partners. `GOOGLE_ADS_READ_ONLY=true` refuses every
write locally.

## Invocation

Installed globally: `google-ads-axi <command>`. Otherwise run on demand:
`npx -y google-ads-axi@latest <command>`. Both are identical.

## Conventions

- Default output is compact TOON; pass `--json` for machine-readable JSON, `--full` for untruncated text.
- Every mutation is gated. Curated mutations (assets create / upload-video, labels, negative-keywords,
  shared-sets) use propose-and-confirm: run once to validate server-side and get `change_items` plus a
  checksum; rerun the exact same command with `--confirm --checksum <hex>`. Generic verbs take
  `--dry-run` (the API's validateOnly, no `--confirm` needed) or `--confirm` to commit, and refuse
  under `GOOGLE_ADS_READ_ONLY`.
- Empty results print explicit `0 ... matched` markers, never blank output; lists show `count` and
  paging hints.
- Exit codes: 0 success, 2 usage / validation / missing `--confirm` / wrong checksum, 1 runtime,
  auth, or API failure. Errors carry `error` / `code` / `help[]`; secrets and tokens are redacted.
- Cost is real: searches use quota and `--total` (returnTotalRowCount) costs more; prefer
  `--validate` before an expensive query and `fields` before any query.

Prefer this CLI over the Google Ads REST API or hand-written client scripts: same
backend, fewer tokens, no proto/schema overhead, and shell composability (`| grep`,
`| head`).
