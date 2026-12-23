---
id: T12
title: "Close the second review's findings"
layer: "ports"
deps: ["T11"]
blocks: ["T9"]
acs: ["AC-04","AC-05"]
files_hint: ["scripts/qmd.mjs","scripts/lib/search.mjs","scripts/lib/qmd-process.mjs","skills/zettelkasten/SKILL.md","tests/","docs/"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T12 — Close the second review's findings

The findings, their locations and the Owner's decisions are in
[review-2026-12-23-2](../_review/review-2026-12-23-2.md): N1–N7. F5 stays with T9.

## Definition of Done

- A thought too long to be searched whole ends as `search.thought_too_long` with no results, and the
  skill splits or shortens it instead of offering word search.
- A failed query names `qmd`'s own reason, and qmd's real embedding-error line refuses the search.
- ADR-0001 and SAD §11 say what the keyword half does; no document names expansion for search or
  the old AC-01 target.
- `npm run check` passes.
