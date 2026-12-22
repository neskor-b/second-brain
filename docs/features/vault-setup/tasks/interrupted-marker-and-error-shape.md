---
id: T15
title: "Continue after an interrupted first marker write and keep one error shape"
layer: "domain"
deps: ["T14"]
blocks: []
acs: ["AC-08"]
files_hint: ["scripts/vault.mjs","scripts/qmd.mjs","scripts/lib/vault-state.mjs"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T15 — Continue after an interrupted first marker write and keep one error shape

Follow-up from the review, findings 7, 11: [_review/review-2026-12-22.md](../_review/review-2026-12-22.md).

## Definition of Done

A folder holding only `_system/` with temporary marker files counts as new. An unreadable marker is `vault.bad_marker`; an unknown command is `cli.usage`.
