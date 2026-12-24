---
id: T18
title: "Forbid reading an outside target during repair"
layer: "app"
deps: []
blocks: []
acs: ["AC-10"]
files_hint: ["skills/vault-health/SKILL.md","tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T18 — Forbid reading an outside target during repair

Follow-up from round 2 of the review of 2026-12-24. The problem, place and suggested fix of findings N5
are in [the review record](../_review/review-2026-12-24.md).

## Definition of Done

Each of findings N5 has a test that failed before the fix; `npm run check` passes.
