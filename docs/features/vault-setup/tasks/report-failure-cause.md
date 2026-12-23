---
id: T18
title: "Report the cause of a failed qmd run, not its last line"
layer: "ports"
deps: ["T16"]
blocks: []
acs: ["AC-02", "AC-08"]
files_hint: ["scripts/lib/qmd-process.mjs", "tests/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T18 — Report the cause of a failed qmd run, not its last line

Follow-up from the review, finding 1: [_review/review-2026-12-22-round-2.md](../_review/review-2026-12-22-round-2.md).

## Definition of Done

With multi-line stderr as qmd and Node print it, the reported reason is the error line, not the Node version or the qmd doctor hint.
