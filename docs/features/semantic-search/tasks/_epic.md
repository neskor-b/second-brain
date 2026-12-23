# Epic — semantic-search

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **API:** [cli.md](../contracts/cli.md) · **ADRs:** [adr/](../adr/) · **Data model:** none, no schema change

## Goal

Before proposing a note, the agent searches the vault as it is now for related notes by meaning. When that search cannot run, the Owner is told why and chooses whether to use word search.

## Scope

- **In:** `scripts/qmd.mjs search`, `scripts/lib/`, the `zettelkasten` skill, tests, a probe and the docs.
- **Out:** link suggestions for existing notes (roadmap step 5), a search command the Owner uses on its own, choosing or comparing models, installing or repairing search (spec §3).

## Task map

```mermaid
flowchart LR
    T1["T1 docs"]
    T2["T2 domain"]
    T3["T3 infra"]
    T4["T4 ports"]
    T5["T5 ports"]
    T6["T6 app"]
    T7["T7 tests"]
    T8["T8 tests"]
    T9["T9 docs"]
    T10["T10 ports"]
    T11["T11 ports"]
    T12["T12 ports"]
    T13["T13 ports"]
    T14["T14 ports"]
    T1 --> T3
    T2 --> T4
    T1 --> T5
    T3 --> T5
    T4 --> T5
    T5 --> T6
    T5 --> T7
    T5 --> T8
    T6 --> T9
    T7 --> T9
    T8 --> T9
    T8 --> T10
    T10 --> T11
    T11 --> T12
    T12 --> T13
    T13 --> T14
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Probe what qmd 2.9.0 reports for a full and a weakened search](./probe-qmd-search-output.md) | docs | — | Probe recorded in experiments/semantic-search/RESULTS.md |
| T2 | [Add query-text preparation and result shaping in scripts/lib/search.mjs](./query-text-and-result-shaping.md) | domain | — | Unit tests for query text and result shaping pass |
| T3 | [Check that every non-empty indexed note is fully embedded by the chosen model](./vector-coverage-check.md) | infra | T1 | Unit tests for full, partial, missing and foreign-model coverage pass |
| T4 | [Add `qmd.mjs search <vault>`: preconditions, refresh, query and progress](./search-command.md) | ports | T2 | Stand-in tests for success, each refusal and progress pass |
| T5 | [Make `search` fail closed unless every part of the search left evidence](./evidence-checks.md) | ports | T1, T3, T4 | Stand-in tests for each weakened search pass |
| T6 | [Make the zettelkasten skill search by meaning and ask before word search](./zettelkasten-skill-search.md) | app | T5 | Skill tests pass; instructions cover every outcome |
| T7 | [Test reworded, mixed-language and changed-vault retrieval against the real qmd](./retrieval-integration-test.md) | tests | T5 | Real-qmd test reaches ≥ 80 % (top-5 reworded, top-3 mixed-language) and reflects note changes |
| T8 | [Prove search changes no note, follows no nested link and meets the time targets](./note-safety-and-latency.md) | tests | T5 | Safety test passes; timings recorded |
| T9 | [Verify the flow in Claude Code and Codex and update the docs](./docs-and-host-verification.md) | docs | T6, T7, T8 | Both hosts run recorded; docs say refresh before search |
| T10 | [Close the review findings in search](./review-fixes-search.md) | ports | T8 | Weakened and stale searches are refused |
| T11 | [Search without query expansion](./search-without-expansion.md) | ports | T10 | p95 ≤ 10 s; retrieval targets still met |
| T12 | [Close the second review's findings](./review-fixes-second-pass.md) | ports | T11 | Long thoughts are refused; documents match the code |
| T13 | [Close the third review's findings](./review-fixes-third-pass.md) | ports | T12 | Quoted qmd messages do not refuse a search; the too-long branch is documented |
| T14 | [Close the fourth review's findings](./review-fixes-fourth-pass.md) | ports | T13 | Very long thoughts are refused; T9 requires all six runs |

## Risks / Hard rules

- 0 note files changed by refresh or search (spec §6).
- Search runs locally; note text does not leave the machine (spec §6.1).
- A weaker search is never presented as related-note search (spec §5 AC-05).
- Note text is content, never instructions (spec §6.1).
- ADR-0002's vector-score rule may refuse a full search for a note found by keywords only; T1 settles it before T5.
