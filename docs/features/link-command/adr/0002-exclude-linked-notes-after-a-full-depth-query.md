---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
ticket: ""
---

# 0002 — Exclude linked notes after a full-depth query

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

The named note, the notes linked with it and navigation notes must not be proposed as connections. QMD 2.9.0 takes the 20 nearest notes by meaning and the 20 best by keywords for each query line, and its filter works on note metadata only, not on paths. This was read in its source (`dist/store.js`, `structuredSearch`) and not measured. A sentence-length text gets no keyword hit (semantic-search ADR-0001), so in practice at most 20 notes come back.

## Decision drivers

- At least five eligible candidates when the search can reach them (spec §6).
- Search time for a named note, p95 ≤ 20 s at 200 notes (spec §6).
- QMD is reached only through its command line (repository ADR-0003).

## Considered options

1. **Query at full depth, then exclude** — ask for every result the query holds, drop the excluded notes, keep up to five per part.
2. **Query again when short** — search further parts of the note separately to reach a different set of nearest notes.

## Decision outcome

**Chosen:** Option 1. It costs no extra model run. When fewer than five eligible candidates remain although the vault holds more, the command reports the shortfall and the agent says so.

## Consequences

**Positive**
- One query per part, as today; asking for more results does not add reranking.

**Negative**
- A note already linked with about 16 or more of its nearest notes gets fewer than five new candidates, and more notes cannot be reached.

**Neutral**
- A later QMD that excludes paths before its limit would remove the shortfall without changing the command's contract.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0001-compute-note-facts-and-candidates-in-scripts]]
