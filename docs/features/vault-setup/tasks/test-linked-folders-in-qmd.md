---
id: T20
title: "Test the link refusal of download, rebuild and trial"
layer: "tests"
deps: ["T19"]
blocks: []
acs: []
files_hint: ["tests/qmd-trial.test.mjs"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T20 — Test the link refusal of download, rebuild and trial

Follow-up from the review, finding 5: [_review/review-2026-12-22-round-2.md](../_review/review-2026-12-22-round-2.md).

## Definition of Done

Removing the link check in assertAcceptedVault makes a test fail.
