---
id: T19
title: "Pull a model beside local placeholders and pin that cached models survive"
layer: "ports"
deps: ["T18"]
blocks: []
acs: ["AC-04", "AC-08"]
files_hint: ["scripts/lib/search-settings.mjs", "scripts/lib/qmd-process.mjs", "tests/", "docs/features/vault-setup/contracts/cli.md"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T19 — Pull a model beside local placeholders and pin that cached models survive

Follow-up from the review, finding 2, 3: [_review/review-2026-12-22-round-2.md](../_review/review-2026-12-22-round-2.md).

## Definition of Done

The pull settings name the model once; the other roles are a local placeholder. A test fails if the pull can see cached models.
