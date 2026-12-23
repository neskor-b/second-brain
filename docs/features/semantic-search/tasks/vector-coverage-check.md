---
id: T3
title: "Check that every non-empty indexed note is fully embedded by the chosen model"
layer: "infra"
deps: ["T1"]
blocks: ["T5"]
acs: ["AC-05"]
files_hint: ["scripts/lib/model-state.mjs","tests/qmd-check.test.mjs","tests/helpers/qmd.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T3 — Check that every non-empty indexed note is fully embedded by the chosen model

## Place in the sequence

- **Blocked by:** T1 — Probe what qmd 2.9.0 reports for a full and a weakened search · **Blocks:** T5 — Make `search` fail closed unless every part of the search left evidence · **Wave:** 2.
- **Lane:** own lane.

## Why (user story)

> ### US-04: Know when search is weaker
>
> **As an** Owner
> **I want** to be told when related-note search cannot run and to choose what happens
> **So that** I never mistake a weaker search for a full one
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It catches a note that search by meaning would silently not see.

## Inlined context

> **Chosen:** Option 1. Matching messages alone passes a weaker search as soon as QMD renames one; requiring positive evidence makes such a change fail closed.
>
> — `ADR-0002 Decision outcome, verbatim` · full text: [0002-require-evidence-that-every-part-of-the-search-ran.md](../adr/0002-require-evidence-that-every-part-of-the-search-ran.md)

> - One note that cannot be embedded makes search unable to run until it is fixed.
>
> — `ADR-0002 Consequences, negative, verbatim` · full text: [0002-require-evidence-that-every-part-of-the-search-ran.md](../adr/0002-require-evidence-that-every-part-of-the-search-ran.md)

> | Evidence | Every non-empty indexed note has all chunks embedded by the chosen model; no known failure message; returned notes show vector and reranker scores; an empty result is accepted only when the index holds no non-empty note | ADR-0002 |
>
> — `sad.md §8, Evidence, verbatim` · full text: [sad.md](../sad.md)

> ```text
>     ├── model-state.mjs      extended: vector coverage of the indexed notes
> ```
>
> — `sad.md §5, model-state.mjs, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
> | Note safety | 0 note files changed by refresh or search | Automated test comparing note files before and after |
>
> — `spec.md §6, Note safety, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> 7. Every non-empty indexed note has all its chunks embedded by the chosen model.
>
> — `cli.md §Order of work, step 7, verbatim` · full text: [cli.md](../contracts/cli.md)

> | `index.incomplete_vectors` | a non-empty note lacks vectors after the refresh | names the notes to fix, then retry | 1 |
>
> — `cli.md §Failure, index.incomplete_vectors, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-05 — domain invariant: no silent fallback

> **Given** search would use a model other than the chosen one, or one of its parts fails while results still come back
> **When** the agent searches before a proposal
> **Then** the agent treats related-note search as unable to run and does not present those results as its findings
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Read `experiments/semantic-search/RESULTS.md` (T1) for how empty and multi-chunk notes are stored
- [ ] Extend `writeIndex` in `tests/helpers/qmd.mjs` with the columns the check reads, then write the failing tests
- [ ] `scripts/lib/model-state.mjs`: add a read-only function, through the existing `withIndex`, that returns the paths of active non-empty notes lacking any chunk vector of `MODELS.embed.uri`, and whether the index holds any non-empty note other than a trial sample

## Edge cases

| Case | Behaviour |
|---|---|
| Empty note with no vectors | Not reported |
| Note with 2 of 3 chunks embedded | Reported by path |
| Deactivated (removed) note without vectors | Not reported |
| Index without the expected tables | The function throws; the caller reports the index as unreadable |

## Definition of Done

- [ ] Tests on prepared indexes show the coverage function names each non-empty note with a missing chunk or a foreign-model vector, and returns nothing for a fully covered index.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
