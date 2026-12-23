---
id: T13
title: "Close the third review's findings"
layer: "ports"
deps: ["T12"]
blocks: ["T9"]
acs: ["AC-01","AC-04"]
files_hint: ["scripts/qmd.mjs","scripts/lib/search.mjs","skills/zettelkasten/SKILL.md","tests/","docs/"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T13 — Close the third review's findings

The findings, their locations and the Owner's decisions are in
[review-2026-12-23-3](../_review/review-2026-12-23-3.md): P1, P3–P5. P2 (the host runs) stays with
T9; this task only adds the run for a too-long thought.

## Definition of Done

- A thought that quotes one of qmd's messages is searched like any other.
- A text too long to hand to `qmd` ends as `search.thought_too_long`.
- SAD §6 and §8, the contract and the skill say what follows a too-long thought, also when it is not
  shortened.
- No document names query expansion for search or the old AC-01 target.
- `npm run check` passes.
