---
id: T15
title: "Close the two gaps in the skill instructions"
layer: "app"
deps: []
blocks: []
acs: ["AC-10","AC-14"]
files_hint: ["skills/vault-health/SKILL.md","tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T15 — Close the two gaps in the skill instructions

Follow-up from the review of 2026-12-24. The problem, place and suggested fix of findings F12, F14
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings F12, F14 has a test that failed before the fix; `npm run check` passes.
