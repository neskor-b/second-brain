---
status: Draft
feature: vault-health
updated_at: "2026-12-24"
---

# API sync report — vault-health

Contract: [`cli.md`](./cli.md). `data-model.md` is absent: a legal skip, because the plugin has no
datastore and no migrations (SAD §2) and the spec adds no stored entity. There is no existing schema
either, so origins point to the spec, SAD and ADRs. No async flows, so no `events.md`.

## A. Field origins

| schema_path | origin | confidence |
|---|---|---|
| argument `<vault>`, report `.vault` | SAD §8 Preconditions, Report | high |
| argument `--page` | SAD §5 (`health.mjs <vault> [--page N]`) | high |
| `.page`, `.pages` | SAD §8 Long reports | high |
| `.complete`, `.healthy` | SAD §8 Report; AC-06, AC-09 | high |
| `.counts.notes.checked`, `.notChecked` | SAD §8 Report; spec §6 Notes accounted for | high |
| `.counts.unchecked`, `.broken.*`, `.ambiguous`, `.orphans` | SAD §8 Report (findings by kind); counting links rather than groups is chosen here | medium |
| `.unchecked[].path`, `.reason` | SAD §8 Not checked; AC-06 | high |
| `.unchecked[].type` | AC-06 (file or folder) | medium |
| `.broken[].kind`, `.target` | SAD §8 Report; AC-01, AC-02. The form of `target` for `place` is chosen here | medium |
| `.broken[].aliasHolders[]` | SAD §8 Report; AC-08 | high |
| `.broken[].links[].note`, `.line`, `.text` | SAD §8 Report; AC-01 | high |
| `.ambiguous[].note`, `.line`, `.text` | SAD §8 Report; `line` and `text` as for broken links | medium |
| `.ambiguous[].candidates[]` | AC-03 | high |
| `.orphans[].note`, `.draft` | AC-04; SAD §8 Report | high |
| page order, group split, page above `pages` | chosen here to make SAD §8 Long reports exact | medium |
| restart when `pages` differ | chosen here; SAD §8 names `counts` | medium |
| `vault.bad_path`, `.not_vault`, `.bad_marker`, `.linked_folder`, `cli.usage` | existing codes in `scripts/` | high |
| `vault.unreadable` | new; SAD §6 flow 4, §8 Error handling | medium |

## B. Drift checklist

1. **Command ↔ story** ✓ (no data model or schema, so checked against spec §4): the one command
   serves US-01, US-02, US-03 and US-05. US-04 is skill behaviour.
2. **Error code ↔ repo** ✓: the repo has no error registry. Five codes already appear in `scripts/`
   with the same meaning; `vault.unreadable` is new.
3. **Validation ↔ constraint** ✓ against SAD §8 and spec §6.1.
4. **Contract ↔ sequences** ✗ (supporting): OQ-2.

## C. Coverage

| AC | Covered by |
|---|---|
| AC-01 | `broken` (`note`, `file`, `outside`), grouped by `target` |
| AC-02 | `broken` kind `place` |
| AC-03 | `ambiguous` with `candidates` |
| AC-04, AC-05 | `orphans` with `draft` |
| AC-06 | `unchecked`, `complete`, `healthy` |
| AC-07 | no entry in any findings array for valid writing |
| AC-08 | `broken[].aliasHolders` |
| AC-09 | `healthy`, `counts.notes.checked` |
| AC-10, AC-11, AC-12, AC-16 | skill content, no command |
| AC-13 | read-only rule of the command |
| AC-14 | `vault.not_vault` and the other refusals |
| AC-15 | the command never reads the marker state as a condition and never runs `qmd` |

| §6 branch | Contract |
|---|---|
| flow 1: not our vault, or linked system folder or marker | `vault.not_vault`, `vault.bad_marker`, `vault.linked_folder` |
| flow 1 and 4: healthy, findings, incomplete | `healthy`, `complete`, findings arrays |
| flow 3: ambiguous, outside, nothing matches, alias, missing place, orphan | `ambiguous`, `broken` kinds, `aliasHolders`, `orphans` |
| flow 4: vault folder unreadable | `vault.unreadable` |
| flow 4: further pages, counts differ | `--page`, Pages rules |
| flow 2: repair | skill content, no command |

## D. Findings and open questions

- [ ] OQ-1: the page size limit is not measured on either host (SAD §11). — owner: implement, due:
  before the contract is finalized
- [ ] OQ-2: no §6 branch shows `vault.bad_path` or `cli.usage`. They are script guards. — owner:
  sequences, due: before the contract is finalized
- [ ] OQ-3: the skill notices a change between pages only through `counts` and `pages`; a vault
  edited so that both stay equal can give a page set with a finding missing or repeated. — owner:
  design, due: before the contract is finalized
