---
id: T11
title: "Search without query expansion"
layer: "ports"
deps: ["T10"]
blocks: ["T9"]
acs: ["AC-01","AC-02","AC-05"]
files_hint: ["scripts/qmd.mjs","scripts/lib/search.mjs","tests/","experiments/semantic-search/"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T11 — Search without query expansion

Review finding F6: the p95 search time missed the 10 s target. Cause and the Owner's decision are in
[LATENCY.md](../../../../experiments/semantic-search/LATENCY.md); the design change is in ADR-0001.

## Definition of Done

- The query is sent as `lex:` and `vec:` lines; any thought still searches as plain text.
- The retrieval integration test meets AC-01 and AC-02, p95 is at most 10 s at 200 notes, and
  `npm run check` passes.
