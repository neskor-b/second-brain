---
id: T24
title: "Fail the trial when qmd skips the reranker"
layer: "ports"
deps: ["T23"]
blocks: []
acs: ["AC-02"]
files_hint: ["scripts/qmd.mjs", "tests/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T24 — Fail the trial when qmd skips the reranker

Follow-up from the review, finding 1: [_review/review-2026-12-22-round-3.md](../_review/review-2026-12-22-round-3.md).

## Definition of Done

A qmd that answers without its reranker and exits 0 ends the trial with trial.search_failed; the vault stays unfinished.
