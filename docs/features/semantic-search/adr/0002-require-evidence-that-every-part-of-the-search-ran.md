---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-23"
feature_size: "S"
ticket: ""
---

# 0002 — Require evidence that every part of the search ran

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

QMD 2.9.0 exits successfully and returns results when parts of a search fail: a reranker that cannot load leaves every score at zero or, with no memory to rank, at 0.5, a query that cannot be embedded drops vector search, and chunks that fail to embed are only listed in the output of `qmd embed`. Results obtained that way must not be presented as related-note search.

## Decision drivers

- No silent fallback: a search with another model or a failed part counts as unable to run (spec §5 AC-05).
- The Owner always knows which search a proposal rests on (spec §2).

## Considered options

1. **Evidence plus failure messages** — read the index to see that every non-empty note has all its vectors from the chosen model, fail on QMD's known failure messages, and require `--explain` output to show vector and reranker scores (see the amendment below).
2. **Failure messages plus the index check** — the same without the `--explain` scores, as the setup trial does.

## Decision outcome

**Chosen:** Option 1. Matching messages alone passes a weaker search as soon as QMD renames one; requiring positive evidence makes such a change fail closed.

**Amended 2026-12-23 (Owner), after the T1 probe:** the score evidence is *at least one result has a
vector score, and every result has a reranker score above zero*. A full search returns notes found by
keywords only, which have no vector score
([probe](../../../../experiments/semantic-search/RESULTS.md)).

**Amended 2026-12-23, after review:** qmd 2.9.0 gives every result 0.5 when it has no memory to rank,
so results that all score exactly 0.5 are refused too. So are its embedding-error messages, a note
that `update` could not read, and an `embed` skipped because another run holds the lock.

## Consequences

**Positive**
- A part that silently does not run is caught without knowing its message.
- A note left without vectors stops the search instead of being invisible to it.

**Negative**
- Depends on QMD's internal `content_vectors` table and the `--explain` output; an upgrade can cause false refusals.
- Query expansion has no positive evidence, because QMD legitimately skips it on a strong keyword match; its failure is caught by message only.
- One note that cannot be embedded makes search unable to run until it is fixed.

**Neutral**
- The setup trial can adopt the same checks later.

## Links

- Spec: [[../spec.md]] §5 AC-05
- SAD: [[../sad.md]] §4, §8
- Related ADR: [[0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries]]; vault-setup ADR-0003
