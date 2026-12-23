---
id: T21
title: "Finish the trial when the progress pipe is closed"
layer: "ports"
deps: ["T20"]
blocks: []
acs: ["AC-08"]
files_hint: ["scripts/lib/qmd-process.mjs", "tests/qmd-trial.test.mjs"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T21 — Finish the trial when the progress pipe is closed

Follow-up from the review, finding 7: [_review/review-2026-12-22-round-2.md](../_review/review-2026-12-22-round-2.md).

## Definition of Done

A closed stderr does not crash the trial; no sample is left.
