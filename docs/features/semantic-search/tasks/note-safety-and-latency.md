---
id: T8
title: "Prove search changes no note, follows no nested link and meets the time targets"
layer: "tests"
deps: ["T5"]
blocks: ["T9"]
acs: ["AC-03","AC-08"]
files_hint: ["tests/qmd-search.safety.test.mjs","experiments/semantic-search/"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T8 — Prove search changes no note, follows no nested link and meets the time targets

## Place in the sequence

- **Blocked by:** T5 — Make `search` fail closed unless every part of the search left evidence · **Blocks:** T9 — Verify the flow in Claude Code and Codex and update the docs · **Wave:** 4.
- **Lane:** shares `experiments/semantic-search/` with T1 — serialized.

## Why (user story)

> ### US-03: Search the current vault
>
> **As an** Owner
> **I want** my own edits to be searched without any extra step
> **So that** results match what is in the vault now
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

It proves that keeping the search current costs the Owner neither their notes nor much time.

## Inlined context

> | Index refresh with nothing changed | ≤ 1 s at 200 notes | Timed run on a temporary vault |
> | Index refresh after one changed note | ≤ 3 s at 200 notes | Timed run on a temporary vault |
> | Search with a new query, refresh included | p95 ≤ 10 s at 200 notes | Timed run on a temporary vault |
> | Throughput, availability | N/A: one Owner, local, on demand | — |
> | Note safety | 0 note files changed by refresh or search | Automated test comparing note files before and after |
>
> — `spec.md §6, NFR, verbatim` · full text: [spec.md](../spec.md)

>   - A link nested inside a vault folder: it is not followed, so what it points to is neither read nor searched.
>
> — `spec.md §6.1, nested link, verbatim` · full text: [spec.md](../spec.md)

> | Latency: at 200 short synthetic notes most new queries took 5 to 6 s, one first run 9.6 s (2026-12-23); longer notes or a loaded machine may exceed the p95 target | Medium | Time it during implementation and the final real-vault test (spec §8); progress is shown meanwhile | neskor |
>
> — `sad.md §11, latency risk, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
> | Note safety | 0 note files changed by refresh or search | Automated test comparing note files before and after |
>
> — `spec.md §6, Note safety, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> It never downloads a model, rebuilds the index, rewrites settings, changes the marker or changes a
> note or system file. It asks no question.
>
> — `cli.md §Command, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-03 — cross-context

> **Given** the Owner added, changed or removed notes in the note application since the last search
> **When** the agent next searches for related notes
> **Then** the results reflect the notes as they are now and name no removed note
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — happy path

> **Given** related-note search returned notes
> **When** the agent presents its proposal
> **Then** it says which kind of search was used and names each note it considers related and how it relates, and no note has been created or changed by searching
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `tests/qmd-search.safety.test.mjs`: compare `snapshot()` of the vault, `.qmd/index.sqlite*` aside, around a successful and a refused search; skip without `qmd` or models
- [ ] Same file: a link inside `notes/` pointing outside the vault is absent from the index and the results
- [ ] Time on a temporary 200-note vault: unchanged refresh (≤ 1 s), one changed note (≤ 3 s), new query with refresh (p95 ≤ 10 s); record machine, runs and numbers in `experiments/semantic-search/` (a new file, so T1's is not rewritten)

## Edge cases

| Case | Behaviour |
|---|---|
| A target is missed | Recorded and reported to the Owner; the target is not edited |
| `qmd` or a model absent | Tests skip |

## Definition of Done

- [ ] A real-qmd test shows note files identical before and after successful and failed searches and nothing indexed behind a nested link, and timings at 200 notes are recorded against the three targets.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
