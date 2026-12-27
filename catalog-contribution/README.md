# Contributing google-ads-axi to the AXI catalog

This directory holds everything needed to list google-ads-axi in the
community catalog on <https://axi.md/>. **Do this only after** the package is
published to npm and the GitHub repo is public and dogfooded - the catalog
links to both. Follow the contributor workflow in
<https://github.com/kunchenguid/axi/blob/main/CONTRIBUTING.md>; it is
summarized below with the exact entry to add.

> **Decision needed before starting.** Upstream requires human-authored PRs to
> `main` to go through [`no-mistakes`](https://github.com/kunchenguid/no-mistakes)
> (v1.30.1+ for fork-based contributions); a GitHub Actions check fails PRs
> without the signature it writes. Bryce no longer uses no-mistakes for his own
> repos. The steps below follow the upstream requirement - confirm the tool is
> installed (or that the requirement has changed) before step 6, or ask the
> maintainer for an alternative path (issue / Discord in CONTRIBUTING.md).

## Preconditions

- [ ] `google-ads-axi` published on npm and installable via
      `npx -y google-ads-axi@latest --version`
- [ ] Public repo live at <https://github.com/brycehamrick/google-ads-axi>
- [ ] The skill installs: `npx -y skills@latest add brycehamrick/google-ads-axi --skill google-ads-axi -g`
- [ ] `npm run prepublishOnly` passes locally (typecheck, tests, catalog and
      skill drift gates, build) and `dist/` is committed and current
- [ ] `no-mistakes` v1.30.1+ installed (`no-mistakes --version`) if the
      upstream requirement still stands - see the note above
- [ ] Node 24 + pnpm available for the axi repo toolchain

## Steps

```sh
# 1. Fork kunchenguid/axi on GitHub, then clone the parent repo and point
#    origin at it (per CONTRIBUTING.md):
git clone git@github.com:kunchenguid/axi.git
cd axi
git remote set-url origin git@github.com:kunchenguid/axi.git
git switch -c add-google-ads-axi

# 2. Append the entry from catalog-entry.yaml to the END of the `community:`
#    list in catalog.yaml (the list is chronological, not alphabetical).

# 3. Regenerate the docs tables (Node 24 + pnpm, matching CI):
pnpm install --frozen-lockfile
pnpm run docs:gen

# 4. Run the same gates CI runs:
pnpm run format:check
pnpm run lint
pnpm --dir packages/axi-sdk-js run build
pnpm --dir packages/axi-sdk-js test

# 5. Commit exactly the three generated files with a conventional message:
git add catalog.yaml README.md docs/index.html
git commit -m "feat: add google-ads-axi to community catalog"

# 6. Initialize the no-mistakes gate with YOUR fork as the push target, then
#    push THROUGH it (never to origin):
no-mistakes init --fork-url git@github.com:brycehamrick/axi.git
git push no-mistakes

# 7. Attach to the pipeline; it opens the PR against kunchenguid/axi once
#    every check passes:
no-mistakes
```

## What the maintainer will check

The `admission:` block the maintainer adds records a reviewed revision and
observations against the AXI principles. Make these easy to verify from the
tagged release (`v0.1.0`):

- Bare `-v/-V/--version` answers before loading the CLI (`bin/google-ads-axi.js` fast path).
- TOON on stdout for results and errors; `VALIDATION_ERROR` exit 2 vs runtime exit 1
  (`test/cli.test.ts` exercises both through the real binary).
- Every mutation gated before any network call: `--confirm` / `--dry-run` on
  generic verbs, propose-and-confirm (`--checksum`) on curated ones, all
  refused under `GOOGLE_ADS_READ_ONLY` (`test/generic.test.ts`, the curated
  test files).
- Home view is live content, not help; `setup hooks` is opt-in;
  `skills/google-ads-axi/SKILL.md` documents every command (`test/skill.test.ts`).
- No credentials or account data anywhere in the repo; tests run against a
  fake client and a local HTTP server only.

## Notes

- Do NOT hand-edit the generated table regions in README.md / docs/index.html
  - the `docs-check` CI job fails on drift; only `pnpm run docs:gen` output is
  committed.
- Do NOT touch `packages/axi-sdk-js/CHANGELOG.md` or
  `.release-please-manifest.json`; release-please owns them and CI fails PRs
  that edit them.
- Keep the description free of account-specific details (customer ids,
  manager ids, developer tokens, credential paths). `catalog-entry.yaml` uses
  none.
- Questions: open an issue at <https://github.com/kunchenguid/axi/issues> or
  use the Discord linked in CONTRIBUTING.md.
