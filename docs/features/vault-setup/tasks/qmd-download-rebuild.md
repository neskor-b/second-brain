---
id: T7
title: "Add `qmd.mjs download` and `rebuild`"
layer: "ports"
deps: ["T6"]
blocks: ["T8"]
acs: ["AC-04", "AC-07", "AC-08"]
files_hint: ["scripts/qmd.mjs", "scripts/lib/qmd-process.mjs", "tests/qmd.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Add `qmd.mjs download` and `rebuild`

## Place in the sequence

- **Blocked by:** T6 — Add `qmd.mjs check` for prerequisites, models and index · **Blocks:** T8 — Add `qmd.mjs trial`, the only command that writes `ready` · **Wave:** 4, after its blockers.
- **Lane:** shares `scripts/qmd.mjs` with T6, T8; `scripts/lib/qmd-process.mjs` with T3; `tests/qmd.test.mjs` with T3, T6, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to turn an empty folder into a vault
> **So that** I can start writing notes without assembling the structure myself
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task fetches the models and replaces a bad index, leaving the vault visibly unfinished until proven.

## Inlined context

> | Download | About 2.6 GB for the three models (measured 2026-12-22); stated before approval; run so that progress or a waiting notice appears at least every 60 s | here |
>
> — `sad.md §8, row «Download», abridged` · full text: [sad.md](../sad.md)

> | The model download can outlast a host's command time limit | Medium | Run it in the background and check on it; a new run continues the setup | neskor |
>
> — `sad.md §11, host time-limit risk, abridged` · full text: [sad.md](../sad.md)

> - Failure: nothing on stdout, one line `second-brain: <code>: <message>` on stderr, non-zero exit.
>   Exit `2` for wrong usage (`cli.usage`), `1` for everything else. Progress lines on stderr (only
>   `download`, `rebuild`, `trial`) start with `second-brain: progress:` and are not errors.
>
> — `contracts/cli.md «Common rules», abridged` · full text: [contracts/cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. `rebuild` replaces the derived QMD index file only.

## API contract

- `download` → `downloaded[]`, `downloadBytes`. Errors: `vault.not_vault`, `vault.settings_differ`, `models.download_failed`.
- `rebuild` → `{ "rebuilt": true }`; writes the marker `unfinished` first. Errors: `vault.not_vault`, `vault.settings_differ`, `models.missing`, `index.rebuild_failed`.
- Progress lines start `second-brain: progress:`.

— `contracts/cli.md, commands `qmd.mjs download <vault>`, `qmd.mjs rebuild <vault>`, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-04 (US-03) — authorization

> **Given** setup has shown its proposal
> **When** the Owner does not approve it
> **Then** nothing is created, changed or downloaded
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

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

- [ ] Add `download`, emitting a progress or waiting line at least every 60 s; this needs an asynchronous child process beside the synchronous `runQmd`, under the same guards — `scripts/qmd.mjs`, `scripts/lib/qmd-process.mjs`
- [ ] Add `rebuild` — `scripts/qmd.mjs`
- [ ] Test success, failure, rerun and progress with a fake `qmd` and a shortened interval — `tests/qmd.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Download fails or is interrupted | `models.download_failed`, marker stays `unfinished`, rerun continues |
| Silent long download | A waiting line still appears |
| Models missing at `rebuild` | `models.missing`, nothing downloaded |
| Rebuild of a `ready` vault fails | Marker is already `unfinished` |

## Definition of Done

- [ ] `node --test tests/qmd.test.mjs` passes for both commands, including failure and progress
- [ ] a test proves no file outside `.qmd/` and the marker changes
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
