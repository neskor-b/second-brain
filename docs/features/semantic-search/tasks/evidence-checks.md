---
id: T5
title: "Make `search` fail closed unless every part of the search left evidence"
layer: "ports"
deps: ["T1","T3","T4"]
blocks: ["T6","T7","T8"]
acs: ["AC-05"]
files_hint: ["scripts/qmd.mjs","scripts/lib/search.mjs","tests/qmd-search.test.mjs","tests/search.test.mjs","tests/helpers/stand-in-qmd.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Make `search` fail closed unless every part of the search left evidence

## Place in the sequence

- **Blocked by:** T1 — Probe what qmd 2.9.0 reports for a full and a weakened search · T3 — Check that every non-empty indexed note is fully embedded by the chosen model · T4 — Add `qmd.mjs search <vault>`: preconditions, refresh, query and progress · **Blocks:** T6 — Make the zettelkasten skill search by meaning and ask before word search · T7 — Test reworded, mixed-language and changed-vault retrieval against the real qmd · T8 — Prove search changes no note, follows no nested link and meets the time targets · **Wave:** 3.
- **Lane:** shares `scripts/lib/search.mjs`, `scripts/qmd.mjs`, `tests/search.test.mjs` with T2; shares `scripts/qmd.mjs`, `tests/qmd-search.test.mjs`, `tests/helpers/stand-in-qmd.mjs` with T4 — serialized.

## Why (user story)

> ### US-04: Know when search is weaker
>
> **As an** Owner
> **I want** to be told when related-note search cannot run and to choose what happens
> **So that** I never mistake a weaker search for a full one
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It guarantees that a weaker search is never returned as related-note search.

## Inlined context

> **Chosen:** Option 1. Matching messages alone passes a weaker search as soon as QMD renames one; requiring positive evidence makes such a change fail closed.
>
> — `ADR-0002 Decision outcome, verbatim` · full text: [0002-require-evidence-that-every-part-of-the-search-ran.md](../adr/0002-require-evidence-that-every-part-of-the-search-ran.md)

> - Depends on QMD's internal `content_vectors` table and the `--explain` output; an upgrade can cause false refusals.
> - Query expansion has no positive evidence, because QMD legitimately skips it on a strong keyword match; its failure is caught by message only.
> - One note that cannot be embedded makes search unable to run until it is fixed.
>
> — `ADR-0002 Consequences, negative, verbatim` · full text: [0002-require-evidence-that-every-part-of-the-search-ran.md](../adr/0002-require-evidence-that-every-part-of-the-search-ran.md)

> | Evidence | Every non-empty indexed note has all chunks embedded by the chosen model; no known failure message; returned notes show vector and reranker scores; an empty result is accepted only when the index holds no non-empty note | ADR-0002 |
>
> — `sad.md §8, Evidence, verbatim` · full text: [sad.md](../sad.md)

> - **When:** a model is missing or different, or a part of the search fails while results still come back.
> - **Then:** search is treated as unable to run and those results are not presented (spec §5 AC-05); word search is used only with the Owner's consent and the proposal says so (AC-04, AC-06, AC-06b).
> - **Limit (accepted):** there is no positive evidence for query expansion; if QMD renames its failure message, a search without expansion passes as full (ADR-0002).
> - **How verify:** tests with a stand-in `qmd` for each failure; a prepared index with another model's vectors and one with a note missing vectors; a manual run of the skill in both hosts for the consent behaviour.
>
> — `sad.md §10, QG-1, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
> | Writes | Search writes only the derived index; it changes no note or system file | spec §6 |
>
> — `sad.md §8, Writes, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> 7. Every non-empty indexed note has all its chunks embedded by the chosen model.
> 8. Query, then the evidence checks of ADR-0002.
>
> — `cli.md §Order of work, verbatim` · full text: [cli.md](../contracts/cli.md)

> - `{"results": []}` is returned only when the index holds no non-empty note other than a trial sample
>   (ADR-0002).
>
> — `cli.md §Success, verbatim` · full text: [cli.md](../contracts/cli.md)

> | `index.incomplete_vectors` | a non-empty note lacks vectors after the refresh | names the notes to fix, then retry | 1 |
> | `search.not_proven` | a part of the search did not run or left no evidence | names the part; run vault setup again | 1 |
> second-brain: search.not_proven: the reranker did not run, so the results are not used; run vault setup again
>
> — `cli.md §Failure, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-05 — domain invariant: no silent fallback

> **Given** search would use a model other than the chosen one, or one of its parts fails while results still come back
> **When** the agent searches before a proposal
> **Then** the agent treats related-note search as unable to run and does not present those results as its findings
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Read T1's result file and the current ADR-0002: T1 may have amended the vector-score rule, and the amended text wins over the quote below
- [ ] Teach `tests/helpers/stand-in-qmd.mjs` to emit `explain` data and the failure messages; write the failing tests
- [ ] `scripts/lib/search.mjs`: evidence checks on qmd's stderr (`Structured query expansion failed`, `Reranker unavailable`) and on the `explain` scores
- [ ] `scripts/qmd.mjs`: after the refresh, call the coverage function (T3) and answer `index.incomplete_vectors` with the note names; after the query, run the evidence checks and answer `search.not_proven` naming the part
- [ ] Return `{"results": []}` only when the index holds no non-empty note other than a trial sample

## Edge cases

| Case | Behaviour |
|---|---|
| qmd exits 0 with a failure message | `search.not_proven`, no results |
| All reranker scores zero | `search.not_proven` |
| Empty result although non-empty notes are indexed | `search.not_proven` |
| Vault with no notes | `{"results": []}`, exit 0 |
| qmd renames its expansion message | Passes as full — accepted limit (ADR-0002) |

## Definition of Done

- [ ] Tests show that a failed expansion or reranker, missing scores, a note without vectors and an unexplained empty result each end non-zero with the contract's code and no results on stdout.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
