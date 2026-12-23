---
id: T25
title: "End the download at once when it is stopped"
layer: "ports"
deps: ["T24"]
blocks: []
acs: ["AC-08"]
files_hint: ["scripts/qmd.mjs", "scripts/lib/qmd-process.mjs", "tests/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T25 — End the download at once when it is stopped

Follow-up from the review, finding 3: [_review/review-2026-12-22-round-3.md](../_review/review-2026-12-22-round-3.md).

## Definition of Done

A stop signal during a pull ends download with a failure and no further pull, even if the model file is already there.
