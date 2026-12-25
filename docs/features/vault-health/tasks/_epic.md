# Epic — vault-health

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** none (no datastore) · **API:** [cli.md](../contracts/cli.md) · **ADRs:** [adr/](../adr/)

## Goal

On request the Owner learns about every broken or ambiguous link and every orphan note, can trust the report, and can repair a link while seeing the exact change first (spec §2).

## Scope

- **In:** `scripts/lib/links.mjs`, `scripts/health.mjs`, the `vault-health` skill, the link-repair exception in `zettelkasten`, the `vault-setup` description, tests and fixtures, `README.md`.
- **Out:** link suggestions for orphan notes, stale drafts and property checks, web addresses, remembered dismissals, scheduled runs (spec §3); `skills/link/`.

## Task map

```mermaid
flowchart LR
    T1["T1 link-extraction"]
    T2["T2 name-matching"]
    T3["T3 places-and-aliases"]
    T4["T4 health-command-reading"]
    T5["T5 link-findings"]
    T6["T6 orphans-and-verdict"]
    T7["T7 report-pages"]
    T8["T8 acceptance-fixtures-and-timing"]
    T9["T9 vault-health-skill-report"]
    T10["T10 zettelkasten-link-repair-exception"]
    T11["T11 vault-health-skill-repair"]
    T1 --> T2
    T2 --> T3
    T3 --> T5
    T4 --> T5
    T5 --> T6
    T6 --> T7
    T7 --> T8
    T4 --> T9
    T9 --> T11
    T10 --> T11
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Extract links from one note and skip code](./link-extraction.md) | domain | — | `tests/links.test.mjs` passes with a case for every rule of the «What is a link» convention, code cases included. |
| T2 | [Resolve a link target against the vault file list](./name-matching.md) | domain | T1 | `tests/links.test.mjs` passes for name, path, ambiguous, outside, case, Unicode-form and encoded-target cases. |
| T3 | [Read headings, blocks, aliases and draft status of a note](./places-and-aliases.md) | domain | T2 | `tests/links.test.mjs` passes for headings, nested headings, block ids, alias forms and draft status. |
| T4 | [Add the health command: preconditions, vault walk and unchecked files](./health-command-reading.md) | app | — | `tests/health.test.mjs` passes for every error code, the unchecked cases and an unchanged vault snapshot after success and refusal. |
| T5 | [Report broken and ambiguous links](./link-findings.md) | app | T3, T4 | `tests/health.test.mjs` passes for every broken kind, grouping, ambiguity, alias holders and no finding on valid links. |
| T6 | [Report orphan notes and the healthy verdict](./orphans-and-verdict.md) | app | T5 | `tests/health.test.mjs` passes for orphan, draft, connection and healthy or incomplete cases. |
| T7 | [Split a long report into pages](./report-pages.md) | ports | T6 | `tests/health.test.mjs` passes proving each finding is on exactly one page and no page exceeds the limit. |
| T8 | [Prove the quality targets with fixture vaults and a timed run](./acceptance-fixtures-and-timing.md) | tests | T7 | `npm test` passes with both fixture vaults (0 false findings, 100% seeded found) and the 1,000-note run within 5 s. |
| T9 | [Add the vault-health skill that runs the check and presents the report](./vault-health-skill-report.md) | app | T4 | Text tests in `tests/skill-references.test.mjs` for the report rules pass and `npm run validate` accepts the new skill. |
| T10 | [Add the link-repair exception to the zettelkasten rules](./zettelkasten-link-repair-exception.md) | app | — | New and existing tests in `tests/skill-references.test.mjs` pass, including one for the exception and its limits. |
| T11 | [Add the repair flow to the vault-health skill](./vault-health-skill-repair.md) | app | T9, T10 | Text tests in `tests/skill-references.test.mjs` for proposal, asking, re-read and the orphan answer pass. |

## Risks / Hard rules

- A check creates, changes and removes nothing (AC-13); the script never writes notes.
- Zero runtime dependencies; `qmd` is never called by the check.
- Open, from [api-sync-report.md](../contracts/api-sync-report.md): OQ-1 page size not measured on a host (T7 picks a constant; host runs at the final test).
- Open: OQ-2 no §6 branch shows `vault.bad_path` or `cli.usage` (T4 follows the contract's error table).
- Open: OQ-3 a vault edited between pages so that `counts` and `pages` stay equal can lose or repeat a finding (T7 and T9 follow the contract as written; not solved by this breakdown).
