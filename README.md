# google-ads-axi

AXI-compliant CLI for **Google Ads** — agent-ergonomic commands for GAQL
search and reporting, field metadata, accounts, campaigns, assets (including
video uploads), labels, negative keywords, and shared negative sets, plus
every other Google Ads API v26 REST resource through a catalog-driven generic
engine. A complete port of the `google-ads-mcp` server with the same
propose-and-confirm safety workflow. Built on the [AXI](https://axi.md/)
principles.

```
$ google-ads-axi
description: "Google Ads for agents - GAQL search and reporting, field metadata, assets, labels, negative keywords, shared negative sets, and every other Google Ads API resource over REST"
auth: service-account
accessible_accounts: 1
account_ids[1]: 1234567890
customer[1]{id,name,status,manager,currency,source}:
  1234567890, Acme Corp, ENABLED, false, USD, auto
last_7_days[1]{campaigns_status,clicks,impressions,cost_micros,conversions}:
  ENABLED,1204,301250,25000000,36
top_campaigns[3]{id,name,status,clicks,cost_micros}:
  ...
help[5]: Run `google-ads-axi search --resource campaign ...`, Run `google-ads-axi campaigns list --metrics`, ...
```

## Install

```
npm install -g google-ads-axi
```

Or run on demand: `npx -y google-ads-axi@latest <command>`. Requires Node 22+.

Agent skill (Claude Code, Codex, OpenCode, and anything that reads the
[Agent Skills](https://agentskills.io) format):

```
npx -y skills@latest add brycehamrick/google-ads-axi --skill google-ads-axi -g
```

Ambient context instead (or as well): `google-ads-axi setup hooks` injects the
home dashboard into every Claude Code / Codex / OpenCode session. You only
need one of the two; the hook shows live state, the skill costs nothing per
session.

## Authentication

1. Create a service account key ([service accounts](https://developers.google.com/google-ads/api/docs/oauth/service-accounts)), download the JSON, and export its path:

```
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
```

2. In Google Ads: **Admin > Access and security > Add user** with the service
   account's email (or any email) and an access level.
3. API access is granted per **Google Cloud project** (the one that owns the
   service account). Enabling the Google Ads API gives Test access (test
   accounts only); for production accounts apply for Explorer or Basic access on
   the [Google Ads API Overview page](https://console.cloud.google.com/google/ads-apis/overview).
   Developer tokens were sunset on 2026-09-09: `GOOGLE_ADS_DEVELOPER_TOKEN` is
   optional, still sent when set, and ignored by the API.

Credentials are read through Application Default Credentials, so
`service_account` and `authorized_user` key files, `gcloud auth
application-default login`, and workload identity federation all work. A
pre-minted token works too: `GOOGLE_ADS_ACCESS_TOKEN=$(gcloud auth
application-default print-access-token --scopes=https://www.googleapis.com/auth/adwords)`.

Which account: `--customer <id>`, else `GOOGLE_ADS_CUSTOMER_ID`, else
auto-detect when the credentials see exactly one account (several accounts →
a clear error asking for one). Acting through a manager account:
`--login-customer-id <id>` or `GOOGLE_ADS_LOGIN_CUSTOMER_ID`.

`GOOGLE_ADS_READ_ONLY=true` refuses every write locally, before any network call.

## Commands

```
search        GAQL reporting: raw --query, or --resource/--fields/--where/--order-by/--limit
fields        selectable / filterable / sortable attributes, metrics, segments per resource
customers     list | get <id> | clients          accessible accounts, details, manager's accounts
campaigns     list | get <id> [--metrics]         campaigns with optional metrics
assets        list | get | create --type <T> ... | upload-video
labels        list | create | update | remove | attach | detach
negative-keywords  list | add | remove   at CAMPAIGN / AD_GROUP / SHARED_SET level, with guardrails
shared-sets   list | create | rename | remove | attach | detach | attach-account | detach-account
resources     every API resource the CLI covers, grouped
reference     metrics | segments | release-notes   parsed documentation (no credentials)
discovery     the live discovery document summary (no credentials)
api           get | post | patch | delete <path>  raw REST escape hatch
setup         hooks | status | remove   ambient session context
<resource>    every other REST method: google-ads-axi <resource> <verb>
```

## Examples

```sh
# Who am I / which accounts can these credentials see?
google-ads-axi customers list
google-ads-axi customers clients --customer 1234567890 --level all

# Which fields exist before writing a query (never guess)
google-ads-axi fields campaign
google-ads-axi fields get metrics.conversions_value

# Numbers
google-ads-axi search --resource campaign --fields campaign.id,campaign.name,metrics.clicks,metrics.cost_micros \
  --where "segments.date DURING LAST_7_DAYS" --where "campaign.status = 'ENABLED'" --order-by "metrics.cost_micros DESC" --limit 10
google-ads-axi search --query "SELECT change_event.change_date_time, change_event.client_type, change_event.resource_type
  FROM change_event WHERE change_event.change_date_time DURING LAST_7_DAYS" --limit 1000
google-ads-axi campaigns list --status ENABLED --channel SEARCH --metrics --period LAST_30_DAYS --limit 20

# Assets
google-ads-axi assets list --type IMAGE
google-ads-axi assets create --type TEXT --name "Headline A" --text "Shop now"            # proposal + checksum
google-ads-axi assets create --type TEXT --name "Headline A" --text "Shop now" --confirm --checksum <hex>
google-ads-axi assets create --type IMAGE --name "Logo" --image-file ./logo.png
google-ads-axi assets upload-video --title "Demo" --description "Product demo" --file ./demo.mp4 --wait

# Labels
google-ads-axi labels create --name "Q1 promo" --background-color "#1A73E8"
google-ads-axi labels attach --type CAMPAIGN --resource 1234567890 --label 456 --confirm --checksum <hex>

# Negative keywords with guardrails (blast radius, conflicts with positive keywords)
google-ads-axi negative-keywords list --level CAMPAIGN --target 1234567890
google-ads-axi negative-keywords add --level CAMPAIGN --target 1234567890 --keyword "PHRASE:free shipping" --keyword "EXACT:cheap"
google-ads-axi negative-keywords add --level AD_GROUP --target 456 --keywords @negatives.json --confirm --checksum <hex>
google-ads-axi shared-sets create --name "Competitor terms" --type NEGATIVE_KEYWORDS
google-ads-axi shared-sets attach 555 --campaigns 1234567890,1234567891

# Everything else: 101 resources, 177 methods (docs/API-COVERAGE.md)
google-ads-axi resources
google-ads-axi campaignBudgets --help
google-ads-axi campaignBudgets mutate --help
google-ads-axi campaignBudgets mutate --operations @budgets.json --dry-run
google-ads-axi campaignBudgets mutate --operations @budgets.json --confirm
google-ads-axi campaignDrafts promote 42 --confirm
google-ads-axi customers uploadClickConversions --body @conversions.json --confirm
google-ads-axi batchJobs run 987 --confirm
google-ads-axi api get customers/1234567890/paymentsAccounts
```

## Safety

- **Generic verbs** (everything under `<resource> <verb>` and `api post|patch|delete`):
  writes need `--confirm`. Verbs whose request carries `validateOnly` also take
  `--dry-run` (server-side validation, nothing committed, no `--confirm`
  needed). Read-like computations over POST (`generateKeywordIdeas`,
  `generateKeywordHistoricalMetrics`, `search`, ...) need neither; the set is
  in `src/api/catalog.ts` (`READ_LIKE_POST_VERBS`).
- **Curated mutations** (`assets create` / `upload-video`, `labels`,
  `negative-keywords`, `shared-sets`) keep the MCP's propose-and-confirm
  protocol: run once to validate server-side and get `change_items` plus a
  checksum; rerun the exact same command with `--confirm --checksum <hex>`.
  Any change to the parameters (or, for uploads, the file's size or mtime)
  invalidates the checksum.
- **Guardrails** travel in `change_items`: single-word BROAD negative
  warnings, conflicts with active positive keywords, shared-set blast radius
  (affected ENABLED campaigns), and fail-closed verification that REMOVE
  targets really are negative keywords.
- Every gate is checked before any network call; `GOOGLE_ADS_READ_ONLY=true`
  refuses all of them locally.

## Output and exit codes

- Compact TOON by default; `--json` for machine-readable output, `--full` for
  untruncated strings. Rows print flat with dotted keys
  (`campaign.id`, `metrics.clicks`); int64 strings become numbers.
- Definitive empty states (`0 campaigns matched`), never blank output.
- `help[]` next-step suggestions after every result.
- Errors are structured on stdout with `error` / `code` / `help[]`; tokens,
  developer tokens, key material, and loaded credential fields are redacted.
- Exit codes: 0 success, 2 usage / validation / configuration (missing
  `--confirm`, bad checksum, unknown flag, missing credentials file), 1
  runtime / auth / API failure.

## How it talks to the API

REST (`https://googleads.googleapis.com/v26/...`) through
[`google-auth-library`](https://www.npmjs.com/package/google-auth-library)
for credentials and `fetch` for transport; no generated client, no protobuf.
The catalog in `src/api/catalog.ts` is generated from Google's discovery
document (`scripts/fetch-discovery.mjs` → `scripts/discovery/v26.json` →
`scripts/generate-catalog.mjs`), which is what makes every resource reachable
without hand-written per-resource code. `docs/API-COVERAGE.md` lists all 101
resources and 177 methods; `docs/MCP-PARITY.md` maps the MCP server's tools
and resources onto commands.

## Development

```
npm install
npm run build            # tsc -> dist/ (committed)
npm test                 # vitest (builds first)
npm run typecheck
npm run catalog:fetch    # refresh the discovery snapshot, then:
npm run catalog:generate # regenerate src/api/catalog.ts + docs/API-COVERAGE.md
npm run catalog:check    # CI gate: generated files match the snapshot
npm run skill:check      # CI gate: skills/google-ads-axi/SKILL.md matches the commands
```

Run the CLI locally with `node bin/google-ads-axi.js`. Tests use a fake client
and a local HTTP server; nothing reaches Google. See `AGENTS.md` for the
layout and conventions.

## License

MIT
