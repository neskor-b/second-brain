---
id: T13
title: "Keep cached models on a failed download and report the reason"
layer: "ports"
deps: ["T7"]
blocks: []
acs: ["AC-04","AC-08"]
files_hint: ["scripts/qmd.mjs","scripts/lib/qmd-process.mjs","tests/qmd-download-rebuild.test.mjs"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T13 — Keep cached models on a failed download and report the reason

Follow-up from the review, findings 1, 2: [_review/review-2026-12-22.md](../_review/review-2026-12-22.md).

## Definition of Done

Pull each missing model by itself from a temporary folder whose generated settings name only that model, so qmd never looks at a cached file. Put the failure's cause in `models.download_failed`.
