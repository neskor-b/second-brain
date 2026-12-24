---
id: T14
title: "Fix how the command treats what it cannot read"
layer: "app"
deps: []
blocks: []
acs: ["AC-06","AC-14"]
files_hint: ["scripts/health.mjs","tests/health.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T14 — Fix how the command treats what it cannot read

Follow-up from the review of 2026-12-24. The problem, place and suggested fix of findings F6, F13
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings F6, F13 has a test that failed before the fix; `npm run check` passes.
