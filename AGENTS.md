# AGENTS.md

Guidance for AI agents working in this repository.

## What this is

`google-ads-axi` is an AXI-compliant CLI over the Google Ads API v26 REST
interface, and a complete port of the `google-ads-mcp` server (tools,
resources, auth). It aims to be listed in the [AXI catalog](https://axi.md/).
Keep the AXI principles in mind for every change:

1. TOON output by default, `--json` opt-in
2. Flat rows with dotted keys (`campaign.id`, `metrics.clicks`) and 3-6
   columns; `search --fields` / `--describe` for more
3. Truncate with size hints, `--full` escape hatch
4. Pre-computed summaries: `count` on every list, `resource_cost`
   (`queryResourceConsumption`) on searches, `total_results_count` only when
   asked (`--total`, it costs quota)
5. Definitive empty states ("0 campaigns matched")
6. Structured errors on stdout; exit 2 usage / 1 runtime; unknown flags fail
   loud; never prompt
7. Ambient context via `setup hooks`, opt-in only; packaged skill in
   `skills/google-ads-axi/SKILL.md`
8. No-args home view is live content, not help
9. `help[]` next-step suggestions after output
10. Every command has a concise `--help`, and every generic verb has its own
    `<resource> <verb> --help` with request fields and a reference link

## Hard rules

- **Never commit secrets or account data.** `GOOGLE_APPLICATION_CREDENTIALS`
  and (legacy) `GOOGLE_ADS_DEVELOPER_TOKEN` stay in the environment. Never echo key
  contents, tokens, developer tokens, customer ids from a real account, or
  campaign data into files, tests, docs, or examples. Tests use the
  placeholder ids `1234567890` / `customers/123/...` and `example.com` URLs.
  `.gitignore` ignores every `*.json` except an explicit allowlist as a
  safety net against committed key files.
- **Validate before any dependency call.** Flag parsing and enum / id /
  date-range validation happen before `requireAuth`, which happens before the
  auth library loads, which happens before any network call. Every test for a
  gate asserts the fake client saw zero calls.
- **Mutations are gated, verified before any network call.** Generic write
  verbs need `--confirm` (or `--dry-run`); curated mutations use
  propose-and-confirm (`src/lib/propose.ts`): `validateOnly` + checksum first,
  `--confirm --checksum` to commit, with the checksum recomputed from the
  same inputs (and the upload file's size + mtime) on commit. Everything is
  refused under `GOOGLE_ADS_READ_ONLY`. Read-like computations over POST are
  the exception; the set is `READ_LIKE_POST_VERBS` in `src/api/catalog.ts`
  (generated from `READ_LIKE_VERB` in `scripts/generate-catalog.mjs`). Bare
  `generate*` is a write (`generateImages`, `generateText` create assets).
- **Exit codes:** `VALIDATION_ERROR` (and only it) maps to exit 2; everything
  else is 1. The SDK's `exitCodeForError` owns this - do not hand-roll it.
  Configuration problems (missing credentials file, both token and file set)
  are `VALIDATION_ERROR`; absent credentials are `AUTH_REQUIRED`.
- **Token scrubbing:** every error path goes through `toAxiError` →
  `redact()` with `ya29.` / `eyJ…` / `AIza…` / PEM / `Bearer` patterns and the
  loaded credential's fields as secrets.
- **The catalog is generated.** `src/api/catalog.ts` and
  `docs/API-COVERAGE.md` come from `scripts/generate-catalog.mjs` reading the
  trimmed discovery snapshot `scripts/discovery/v26.json` (written by
  `scripts/fetch-discovery.mjs`). Never hand-edit them; `npm run catalog:check`
  fails on drift and must stay offline (never fetch in CI).
- **Network access lives in `src/api/` only** (`rest.ts` for the API,
  `docs.ts` for public documentation and the discovery
  document; the `discovery` command only calls it). Commands receive a `GoogleAdsClient` (`src/api/client.ts`);
  tests pass the fake in `test/helpers.ts`. The real transport is exercised
  against a local HTTP server in `test/rest.test.ts` - never against Google.
- **Commit `dist/` with every source change** (`npm run build`). The build
  output ships in the repo so clone-and-run and GitHub installs need no build
  step.
- **Scripts are compliant Node**: `bin/`, `scripts/`, and `dist/` entrypoints
  start with `#!/usr/bin/env node`, and only `fetch` is used for HTTP.

## Layout

```
bin/google-ads-axi.js        entrypoint; fast-path version probe, then dist/
src/version.ts               leaf module (node builtins only) for the fast path
src/index.ts                 runAxiCli registration: curated + every catalog resource + aliases
src/context.ts               config + lazy client (auth library loads on first call)
src/lib/                     args (strict parseArgs, isHelpArg), env (config + redaction),
                             auth (gates), ids, gaql (query parsing / building), checksum,
                             propose (propose-and-confirm), present (row flattening), coerce,
                             truncate, output
src/api/catalog.ts           GENERATED resource/method catalog (101 resources, 177 methods)
src/api/client.ts            GoogleAdsClient interface (request / stream / upload)
src/api/rest.ts              REST transport: headers, retries, JsonStreamParser, resumable upload
src/api/errors.ts            Google error envelope -> AxiError mapping with hints
src/api/docs.ts              public .md.txt docs (metrics / segments / release notes)
src/engine/                  catalog lookup + aliases, customer resolution, flags, request
                             building (path templating, --set/--body), dispatch (generic command,
                             verb help), search (SearchStream / Search), guardrails (blast
                             radius, keyword conflicts), reference parsing, curated fallback
src/commands/                curated commands (home, setup, search, fields, customers, campaigns,
                             assets, labels, negative-keywords, shared-sets, resources, reference,
                             discovery, api)
skills/google-ads-axi/SKILL.md  installable agent skill (checked by test/skill.test.ts)
docs/API-COVERAGE.md         GENERATED: every resource, verb, request field, write gating
docs/MCP-PARITY.md           MCP tool / resource / auth -> command mapping
scripts/                     fetch-discovery.mjs, generate-catalog.mjs, discovery/v26.json
catalog-contribution/        the AXI catalog entry + runbook (not submitted yet)
test/                        vitest; helpers.ts fake client; rest + cli tests run real code
```

## Commands

```
npm run build             # tsc -> dist/ (committed; rebuild on change)
npm test                  # vitest run (pretest builds)
npm run typecheck
npm run catalog:fetch     # refresh scripts/discovery/v26.json from Google (manual; costs nothing)
npm run catalog:generate  # regenerate src/api/catalog.ts + docs/API-COVERAGE.md
npm run catalog:check     # CI gate (offline)
npm run skill:check       # CI gate: SKILL.md mentions every command and no stale ones
```

Run the CLI locally with `node bin/google-ads-axi.js` (after `npm run build`).
Live smoke tests cost quota: keep to home, one list, one detail, and only with
credentials the user supplied for that purpose. Never run mutation commands
against a real account in CI or agent sessions.

## Conventions

- Wire framing: `googleAds:searchStream` answers with ONE pretty-printed JSON array of batch
  objects streamed in pieces (errors too: `[{"error":{...}}]`); `googleAds:search` answers with a
  plain object. `JsonStreamParser` handles that array framing and concatenated
  objects; `test/rest.test.ts` must script the array framing (a concatenated
  fake hid a 0-rows bug on every GAQL command until the first live run).
- GAQL returns one row per FROM-resource instance (never per selected attribute): `FROM campaign`
  is one row per campaign even when only `campaign.status` + metrics are selected, so status
  totals are summed client-side (home view) and account totals come from `FROM customer ...
  WHERE segments.date ...`, which is a single row. Metrics are refused on manager accounts.
- REST + proto3 JSON: int64 arrives as strings (`clean()` / `numericString()`
  turn them into numbers in `src/lib/present.ts`), enums are names
  (`ENABLED`), field names are camelCase on the wire. GAQL uses snake_case.
  `--set` accepts either spelling for request fields; `--body` must be proto
  JSON as documented in the REST reference.
- GAQL is built, never stringly-typed by hand for the structured path:
  `search --resource/--fields/--where/--order-by/--limit` builds the query
  the MCP built (comma-joined SELECT, ` AND `, `PARAMETERS
  omit_unselected_resource_names=true`); `--query` is passed through
  untouched except for `--limit`. Snake_case field names are validated
  against `^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$` (resources: `^[a-z][a-z0-9_]*$`) before any call.
- Discovery quirks the fetcher normalises: path params live in `parameters`
  not `parameterOrder`; item-bound verbs (`campaignDrafts.listAsyncErrors`)
  omit `customerId` and page through query params; `media.upload` is re-keyed
  to `youTubeVideoUploads.create`; the top-level `v26` resource is keyed
  `planning`; root-level paths (`v26:listPlannableLocations`) lose their
  version prefix.
- Generic verbs: a bare id expands to `customers/{customer}/{collection}/{id}`
  using the template segment before the placeholder (`templateCollectionBefore`);
  a full resource name is used as is and its last segment fills the
  placeholder; composite ids (`456~789`) are ids too.
- Customer resolution: `--customer` > `GOOGLE_ADS_CUSTOMER_ID` > auto when
  exactly one account is accessible (`src/engine/customer.ts`); several
  accounts is a `VALIDATION_ERROR` that names the count, zero is `NOT_FOUND`.
- Curated commands own a resource (`customers`, `campaigns`, `assets`,
  `labels`, `googleAdsFields`) and export their `OWNED` subcommands; anything
  else falls through to the generic engine via `genericFallback`, so
  `campaigns mutate` and `labels create` coexist. `getCommandHelp` uses the
  same split: curated subcommands show curated help, catalog verbs show
  `verbHelp`.
- New curated commands: add the module under `src/commands/`, register it in
  `src/index.ts` (`CURATED` + `COMMAND_HELP`, plus `CURATED_SUBS` / export
  `OWNED` if it owns a resource), and extend `skills/google-ads-axi/SKILL.md`
  + README - `npm run skill:check` fails until every `COMMAND_NAMES` entry is
  documented. New generic coverage needs only a catalog regeneration.
- New test for every gate and every new flag. Fake-client tests script
  responses per path (`contextFor(responder)`); keep fixtures in wire format
  (string int64, camelCase).
- Editing gotcha: the agent write/edit tools sometimes mangle `\"` and
  `"key": ` literals; prefer single-quoted JSON in test strings and re-check
  with `npx tsc --noEmit` after writing test files.
