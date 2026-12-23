---
id: T6
title: "Add `qmd.mjs check` for prerequisites, models and index"
layer: "ports"
deps: ["T2", "T3"]
blocks: ["T7"]
acs: ["AC-04", "AC-07", "AC-09"]
files_hint: ["scripts/qmd.mjs", "scripts/lib/model-state.mjs", "tests/qmd.test.mjs", "package.json"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T6 — Add `qmd.mjs check` for prerequisites, models and index

## Place in the sequence

- **Blocked by:** T2 — Add the vault marker and vault detection library, T3 — Generate the search settings and run QMD only inside an accepted vault · **Blocks:** T7 — Add `qmd.mjs download` and `rebuild` · **Wave:** 3, after its blockers.
- **Lane:** shares `scripts/qmd.mjs` with T7, T8; `scripts/lib/model-state.mjs` with T8; `tests/qmd.test.mjs` with T3, T7, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be told which prerequisite is absent and how to get it
> **So that** I can fix it myself and continue
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task names what is missing before any proposal and reports what would have to be downloaded or rebuilt.

## Inlined context

> **Hard rule:** - Flagged for implementation: flow 1 checks models and index before the folder is inspected. That check must not run QMD inside a folder that has not been accepted (§3 trust boundary).
>
> — `sad.md §6, «Notes on the runtime view», abridged` · full text: [sad.md](../sad.md)

> | Plan before approval | Structure from the vault script plus missing models and an absent, unreadable or wrong-model index from the wrapper; adding new notes to a healthy index is part of the check, not a change to approve | spec §5 AC-04, AC-07 |
> | Download | About 2.6 GB for the three models (measured 2026-12-22); stated before approval; run so that progress or a waiting notice appears at least every 60 s | here |
>
> — `sad.md §8, rows «Plan before approval», «Download», abridged` · full text: [sad.md](../sad.md)

> - Uses the built-in `node:sqlite` module, so Node must be 22.13 or newer.
>
> — `adr/0003 «Consequences», abridged` · full text: [adr/0003](../adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The QMD index is only read.

## API contract

- → `prerequisites.{ok,missing[]{name,howToGet}}` with `name` `node` (< 22.13) \| `qmd` \| `sqlite` (Homebrew SQLite); `models.{missing[],downloadBytes}` with `embed` \| `rerank` \| `expand`; `index` `absent` \| `ok` \| `unreadable` \| `wrong_model`.
- A missing prerequisite is a result (exit 0) with `models` and `index` null. Error: `vault.bad_path`. Downloads nothing, writes nothing.

— `contracts/cli.md, command `qmd.mjs check <vault>`, abridged` · full text: [cli.md](../contracts/cli.md)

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

### AC-09 (US-05) — cross-context

> **Given** the search tool or another prerequisite on the machine is missing
> **When** the Owner runs vault setup
> **Then** setup checks this before showing any proposal, names what is missing and how to get it, leaves the folder unchanged, installs nothing and does not claim success
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Detect the three prerequisites and give an install instruction for each — `scripts/qmd.mjs`
- [ ] Find cached models and read the index model record read-only with `node:sqlite`, using T1 findings; never start QMD inside the folder — `scripts/lib/model-state.mjs`
- [ ] Raise `engines.node` to `>=22.13` — `package.json`
- [ ] Test with a fake `qmd`, a temporary model cache and prepared index files — `tests/qmd.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| `qmd` not on PATH | Listed in `missing[]`, not a crash |
| Index file is not a database | `unreadable` |
| Index vectors come from another model | `wrong_model` |
| All models cached | `missing: []`, `downloadBytes: 0` |

## Definition of Done

- [ ] `node --test tests/qmd.test.mjs` passes for each missing prerequisite and each index value
- [ ] a test proves `check` starts no QMD process inside the folder and leaves it unchanged
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
