---
id: T22
title: "List a qmd that does not run as a missing prerequisite"
layer: "ports"
deps: ["T21"]
blocks: []
acs: ["AC-09"]
files_hint: ["scripts/qmd.mjs", "scripts/lib/model-state.mjs", "tests/"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T22 — List a qmd that does not run as a missing prerequisite

Follow-up from the review, finding 9: [_review/review-2026-12-22-round-2.md](../_review/review-2026-12-22-round-2.md).

## Definition of Done

check lists qmd with howToGet and the reason when qmd --version fails.
