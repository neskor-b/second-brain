---
id: T26
title: "Keep qmd warnings out of the reported failure reason"
layer: "ports"
deps: ["T25"]
blocks: []
acs: ["AC-02", "AC-08"]
files_hint: ["scripts/lib/qmd-process.mjs", "tests/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T26 — Keep qmd warnings out of the reported failure reason

Follow-up from the review, finding 4: [_review/review-2026-12-22-round-3.md](../_review/review-2026-12-22-round-3.md).

## Definition of Done

With a `QMD Warning:` line before the cause, the reported reason is the cause.
