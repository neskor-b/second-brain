---
id: T10
title: "Close the review findings in search"
layer: "ports"
deps: ["T8"]
blocks: ["T9"]
acs: ["AC-01","AC-03","AC-04","AC-05"]
files_hint: ["scripts/qmd.mjs","scripts/lib/search.mjs","scripts/lib/qmd-process.mjs","tests/"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T10 — Close the review findings in search

The findings, their locations and the Owner's decisions are in
[review-2026-12-23](../_review/review-2026-12-23.md): F1–F4 and F7–F9, plus the stale task text F10.

## Definition of Done

- A note qmd could not read, an overlapping refresh, a failed embedding and an unranked result set
  each refuse the search with no results.
- The thought stays plain text after prefix and hyphen removal, and no error repeats it.
- `npm run check` passes.
