---
id: T17
title: "Fix how math is read"
layer: "domain"
deps: ["T16"]
blocks: []
acs: ["AC-01","AC-05","AC-07","AC-09"]
files_hint: ["scripts/lib/links.mjs","tests/links.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T17 — Fix how math is read

Follow-up from round 2 of the review of 2026-12-24. The problem, place and suggested fix of findings N2, N3, N4
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings N2, N3, N4 has a test that failed before the fix; `npm run check` passes.
