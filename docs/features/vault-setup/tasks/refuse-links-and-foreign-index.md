---
id: T14
title: "Refuse linked system folders and an index with other collections"
layer: "ports"
deps: ["T13"]
blocks: []
acs: []
files_hint: ["scripts/vault.mjs","scripts/qmd.mjs","scripts/lib/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T14 — Refuse linked system folders and an index with other collections

Follow-up from the review, findings 5, 6: [_review/review-2026-12-22.md](../_review/review-2026-12-22.md).

## Definition of Done

A symlinked `.qmd`, area or index is refused before anything is written. An index whose collections are not the generated one is `unreadable` (rebuilt after approval) and the trial does not start qmd on it.
