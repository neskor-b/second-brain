---
id: T13
title: "Fix how inline links are read"
layer: "domain"
deps: ["T12"]
blocks: []
acs: ["AC-01","AC-05","AC-06","AC-07"]
files_hint: ["scripts/lib/links.mjs","tests/links.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T13 — Fix how inline links are read

Follow-up from the review of 2026-12-24. The problem, place and suggested fix of findings F3, F4, F5, F7, F9, F11
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings F3, F4, F5, F7, F9, F11 has a test that failed before the fix; `npm run check` passes.
