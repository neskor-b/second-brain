---
id: T12
title: "Fix how code blocks and lists are read"
layer: "domain"
deps: []
blocks: []
acs: ["AC-07","AC-01","AC-05","AC-09"]
files_hint: ["scripts/lib/links.mjs","tests/links.test.mjs","tests/fixtures/vault-health/valid/"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T12 — Fix how code blocks and lists are read

Follow-up from the review of 2026-12-24. The problem, place and suggested fix of findings F1, F2, F10
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings F1, F2, F10 has a test that failed before the fix; `npm run check` passes.
