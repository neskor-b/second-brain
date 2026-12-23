---
id: T1
title: "Probe what qmd 2.9.0 reports for a full and a weakened search"
layer: "docs"
deps: []
blocks: ["T3","T5"]
acs: ["AC-05"]
files_hint: ["experiments/semantic-search/","docs/features/semantic-search/adr/","docs/features/semantic-search/sad.md","docs/features/semantic-search/contracts/cli.md"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T1 — Probe what qmd 2.9.0 reports for a full and a weakened search

## Place in the sequence

- **Blocked by:** nothing · **Blocks:** T3 — Check that every non-empty indexed note is fully embedded by the chosen model · T5 — Make `search` fail closed unless every part of the search left evidence · **Wave:** 1.
- **Lane:** shares `experiments/semantic-search/` with T8 — serialized.

## Why (user story)

> ### US-04: Know when search is weaker
>
> **As an** Owner
> **I want** to be told when related-note search cannot run and to choose what happens
> **So that** I never mistake a weaker search for a full one
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It finds out which signals the real `qmd` gives, so that the evidence checks rest on observed output.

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

> | The Codex sandbox may block GPU use or index writes when the vault is outside the working folder | Medium | The skill asks for the host's approval; a blocked run is reported as unable to search; try one real Codex run early | neskor |
>
> — `sad.md §11, Codex sandbox risk, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
>   - Note text leaving the machine through search: not allowed; search runs locally.
>
> — `spec.md §6.1, abuse case, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-05 — domain invariant: no silent fallback

> **Given** search would use a model other than the chosen one, or one of its parts fails while results still come back
> **When** the agent searches before a proposal
> **Then** the agent treats related-note search as unable to run and does not present those results as its findings
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Build a temporary vault under the scratch or system temp folder with several notes, one with a Cyrillic name and spaces, one empty, one long enough for several chunks — never a real vault
- [ ] Record the `query --json --explain` output shape: `file`, `title`, `snippet`, `score`, `explain.vectorScores`, `explain.rerankScore`
- [ ] Answer: can a returned note have an empty `vectorScores` (found by keywords only)? Try a vault with more notes than the vector candidate list holds. If yes, ADR-0002's «returned notes show vector and reranker scores» would refuse a full search; get the Owner's decision (proposed: at least one result has a vector score, every result has a reranker score above zero) and amend ADR-0002, SAD §8 and `contracts/cli.md`
- [ ] Record how `content_vectors` (`hash`, `seq`, `model`, `total_chunks`) and `documents` / `content` look for empty, one-chunk and multi-chunk notes
- [ ] Record what `update` and `embed` print and their exit status when a chunk fails to embed, and what `query` prints for an empty index
- [ ] Ask the Owner to run one `qmd query` from a Codex session on a vault outside the working folder; record whether GPU use and index writes are allowed, or that the run is still pending

## Edge cases

| Case | Behaviour |
|---|---|
| A signal cannot be provoked on this machine | Record it as not observed, with the source file and line of qmd that emits it |
| Codex run not done yet | Recorded as pending; T9 closes it |

## Definition of Done

- [ ] experiments/semantic-search/RESULTS.md answers every checklist question with the command run and its output, on a temporary vault with qmd 2.9.0, and the vector-score rule is settled with the Owner.
- [ ] No automated test: the result file is the evidence
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
