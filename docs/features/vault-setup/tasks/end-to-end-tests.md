---
id: T11
title: "Add real-QMD end-to-end tests for search scope, repair and self-containment"
layer: "tests"
deps: ["T5", "T8"]
blocks: ["T12"]
acs: ["AC-02", "AC-07", "AC-10"]
files_hint: ["tests/vault-setup.e2e.test.mjs", "tests/fixtures/"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T11 — Add real-QMD end-to-end tests for search scope, repair and self-containment

## Place in the sequence

- **Blocked by:** T5 — Add `vault.mjs apply` with marker-first repair, T8 — Add `qmd.mjs trial`, the only command that writes `ready` · **Blocks:** T12 — Update the project conventions and verify timing in both hosts · **Wave:** 6, after its blockers.
- **Lane:** shares `tests/fixtures/` with T4, T5 — serialized.

## Why (user story)

> **As a** Owner
> **I want** setup to prove which search model is in use
> **So that** related thoughts are not silently missed
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task shows that the two scripts together give a vault whose search can be trusted.

## Inlined context

> **Hard rule:** - **Then:** "0 notes, agreements or style profiles changed or removed; 0 files removed" (spec §6). The plugin's own trial sample and index are outside that count.
> - **Then:** "0 records about a particular vault kept outside it (downloaded models are shared)" (spec §6).
>
> — `sad.md §10, QG-2 and QG-3, abridged` · full text: [sad.md](../sad.md)

> - **How verify:** integration test with isolated config and cache folders, then a file check.
>
> — `sad.md §10, QG-3 verification, abridged` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1. A probe with QMD 2.9.0 showed that nothing is written outside the vault, that the collection path `.` and document paths are relative, and that search works after the folder is moved.
>
> — `adr/0001 «Decision outcome», abridged` · full text: [adr/0001](../adr/0001-keep-search-settings-and-index-in-the-vault-qmd-folder.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02 (US-02) — happy path

> **Given** the vault structure has been created
> **When** setup runs the trial search
> **Then** the Owner is told the vault is ready only if a search using every model that a later search needs finds a temporary sample text and the trial proves that the chosen model served it; a failure of any of those models means not ready, and the sample is removed afterwards
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-07 (US-04) — happy path

> **Given** a vault with a marker, whether healthy, incomplete, interrupted or moved
> **When** the Owner runs vault setup again
> **Then** setup adds or reconnects only what is missing or wrong, changes no note, agreement or style profile, rewrites only the search settings and index that the plugin itself created (settings the Owner edited by hand only after the proposal has shown that change), and repeats the trial search; a proposal and approval are needed only when something would be created, rewritten or downloaded, otherwise the checks run at once
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-10 (US-06) — domain invariant

> **Given** a ready vault
> **When** a search is run over it
> **Then** notes, maps and source records can all appear among the results, and attachments and files from the system area never do
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Run apply, then trial, on a temporary vault with isolated config and cache folders that reuse the downloaded models; skip when `qmd` or models are absent — `tests/vault-setup.e2e.test.mjs`
- [ ] Add a note, a map, a source record, a `_system/` file and an attachment with shared wording; search results include the first three only — same file, `tests/fixtures/`
- [ ] Move the vault, run again, compare the Owner's files; check nothing about the vault was written outside it — same file

## Edge cases

| Case | Behaviour |
|---|---|
| `qmd` or models absent | Tests skip, not fail |
| Moved vault | Trial passes without settings changes |
| Isolated folders would trigger a download | Skip instead of downloading |

## Definition of Done

- [ ] `node --test tests/vault-setup.e2e.test.mjs` passes on the owner's Mac and is not skipped there
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
