---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-22"
feature_size: "S"
ticket: ""
---

# 0003 — Prove the search model from the index and a trial search

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

QMD can silently use a different model from the configured one. A probe with 2.9.0 showed that `qmd status` prints the configured model even when an untrusted run would use the default one, so configuration output proves nothing.

## Decision drivers

- A vault reported as ready really searches with the chosen model (spec §2); target 0 false "ready" reports (spec §7).
- The trial must use every model a later search needs (spec §5 AC-02).
- A failed proof must not present the vault as ready (spec §5 AC-03).

## Considered options

1. **Index record plus trial search** — read the per-vault index read-only to see which model made the sample's vectors, then find the sample with a vector search and with a full `qmd query`.
2. **Trial search with a negative control** — run the search trusted and untrusted and require the untrusted one to fail.
3. **Parse `qmd doctor`** — read its human-readable report on embedding fingerprints and vector reproduction.

## Decision outcome

**Chosen:** Option 1. It checks what was actually stored. For the query side it relies on the vector size: the default model produces 768-number vectors and cannot search an index of 1024-number Qwen3 vectors (the untrusted probe crashed). The full `qmd query` shows that expansion and reranking models load too.

## Consequences

**Positive**
- Direct evidence for the indexing model, and a query that cannot succeed with the default model.
- Any mismatch or unreadable index fails closed: not ready.

**Negative**
- Depends on QMD's internal `content_vectors` table; a QMD upgrade can break the check.
- Uses the built-in `node:sqlite` module, so Node must be 22.13 or newer.
- The query side is proven indirectly: another model with the same vector size would not be caught.

**Neutral**
- Later search-before-create can reuse the same check.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0001-keep-search-settings-and-index-in-the-vault-qmd-folder]]; repository `docs/adr/0003`
