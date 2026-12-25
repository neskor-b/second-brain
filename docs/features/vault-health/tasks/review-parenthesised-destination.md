---
id: T16
title: "Stop a parenthesised destination from hanging the check"
layer: "domain"
deps: []
blocks: ["T17"]
acs: ["AC-01","AC-06"]
files_hint: ["scripts/lib/links.mjs","tests/links.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T16 — Stop a parenthesised destination from hanging the check

Follow-up from round 2 of the review of 2026-12-24. The problem, place and suggested fix of findings N1
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings N1 has a test that failed before the fix; `npm run check` passes.
