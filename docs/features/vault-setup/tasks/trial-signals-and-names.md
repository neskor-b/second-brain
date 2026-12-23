---
id: T16
title: "Clean up an interrupted trial and accept any note name"
layer: "ports"
deps: ["T15"]
blocks: []
acs: ["AC-02","AC-08"]
files_hint: ["scripts/qmd.mjs","scripts/lib/qmd-process.mjs","tests/qmd-trial.test.mjs"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T16 — Clean up an interrupted trial and accept any note name

Follow-up from the review, findings 8, 10: [_review/review-2026-12-22.md](../_review/review-2026-12-22.md).

## Definition of Done

SIGINT, SIGTERM or SIGHUP stops qmd, removes the sample and exits non-zero. A search result path with `%` does not fail the trial.
