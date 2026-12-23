---
id: T5
title: "Add `vault.mjs apply` with marker-first repair"
layer: "app"
deps: ["T4"]
blocks: ["T10", "T11"]
acs: ["AC-01", "AC-07", "AC-08"]
files_hint: ["scripts/vault.mjs", "tests/vault.test.mjs", "tests/fixtures/"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T5 — Add `vault.mjs apply` with marker-first repair

## Place in the sequence

- **Blocked by:** T4 — Add the read-only `vault.mjs plan` command · **Blocks:** T10 — Write the `vault-setup` skill that runs check, propose, apply, prove, report, T11 — Add real-QMD end-to-end tests for search scope, repair and self-containment · **Wave:** 4, after its blockers.
- **Lane:** shares `scripts/vault.mjs` with T4; `tests/vault.test.mjs` with T4; `tests/fixtures/` with T4, T11 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to run setup again on my vault
> **So that** an interrupted, moved or incomplete vault works again without losing my files
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task creates or repairs the structure after approval without touching the Owner's files.

## Inlined context

> **Critical flow 2: repair run** — same participants. The proposal combines the vault script's structure plan with the wrapper's report on missing models and on an index that is absent, unreadable or built with another model. Approval is skipped only when nothing would be created, rewritten, rebuilt or downloaded. The trial always runs, and the marker is set to `unfinished` before it writes anything, so an interrupted run never stays `ready`. It is drawn below.
>
> — `sad.md §6, note to flow 2 «Repair run», abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** - **Then:** "0 notes, agreements or style profiles changed or removed; 0 files removed" (spec §6). The plugin's own trial sample and index are outside that count.
>
> — `sad.md §10, QG-2, abridged` · full text: [sad.md](../sad.md)

> - Folder refusals, marker-first ordering and repair are testable with `node:test`.
>
> — `adr/0002 «Consequences», abridged` · full text: [adr/0002](../adr/0002-create-and-repair-vaults-with-a-script-that-plans-then-applies.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

- → `vault`, `state: "unfinished"`, `created[]`, `rewritten[]`.
- Errors: all of `plan`, plus `vault.settings_differ` (no flag passed; nothing changed) and `vault.write_failed`.

— `contracts/cli.md, command `vault.mjs apply <vault> [--rewrite-settings]`, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-01 (US-01) — happy path

> **Given** the Owner has chosen an empty or not yet existing folder; only the .DS_Store file, the .obsidian settings folder and a .git folder are ignored, and any visible file, even the note application's starter note, means the folder is not empty
> **When** the Owner runs vault setup and approves the proposal
> **Then** the vault holds areas named notes, maps, sources and attachments, plus a system area named _system (these names are the same in every language) with the vault agreements, the style profile and the vault marker, and the Owner is told it is ready; a new style profile has empty sections and a count of zero accepted notes, with no questionnaire
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-07 (US-04) — happy path

> **Given** a vault with a marker, whether healthy, incomplete, interrupted or moved
> **When** the Owner runs vault setup again
> **Then** setup adds or reconnects only what is missing or wrong, changes no note, agreement or style profile, rewrites only the search settings and index that the plugin itself created (settings the Owner edited by hand only after the proposal has shown that change), and repeats the trial search; a proposal and approval are needed only when something would be created, rewritten or downloaded, otherwise the checks run at once
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-08 (US-04) — error

> **Given** setup is interrupted or a model download fails
> **When** the Owner looks at the result
> **Then** the vault carries its marker in an unfinished state, written before anything else, running setup again continues from there, the reason is reported whenever setup could catch the failure, and other actions do not accept the vault until it is ready
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Re-inspect, then write the marker `unfinished` before any other change, then add missing areas and settings — `scripts/vault.mjs`
- [ ] Rewrite differing settings only with `--rewrite-settings`; check this before writing the marker — `scripts/vault.mjs`
- [ ] Test new, repeat, interrupted, moved and edited-settings vaults with a before-and-after file comparison — `tests/vault.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Run twice | Second run creates and rewrites nothing |
| Settings differ and no flag | `vault.settings_differ`, marker and files unchanged |
| A write fails | `vault.write_failed`; what exists carries an `unfinished` marker |
| Refused folder | Nothing changed |

## Definition of Done

- [ ] `node --test tests/vault.test.mjs` passes, including preservation by file comparison
- [ ] a test proves the marker is written before the first area
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
