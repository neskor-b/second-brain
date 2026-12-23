---
status: Draft
feature: semantic-search
updated_at: "2026-12-23"
---

# API sync report — semantic-search

Contract: [`cli.md`](./cli.md). `data-model.md` is absent: a legal skip, because the feature changes
no schema, the plugin has no datastore and no migrations, and SAD §5 adds no entity. There is no
existing schema either, so origins point to the spec, SAD, ADRs and shipped code. No async flows, so
no `events.md`.

## A. Field origins

| schema_path | origin | confidence |
|---|---|---|
| search.vault | SAD §8 Preconditions; existing commands of `scripts/qmd.mjs` | high |
| search.stdin | ADR-0001; SAD §8 Query text | high |
| search.results[] (up to 5) | SAD §8 Results | high |
| search.results[].path | SAD §8 Results; QMD 2.9.0 stores the literal relative path | high |
| search.results[].title, .score, .snippet | SAD §8 Results | high |
| search.results[].score range 0 to 1 | QMD 2.9.0 blended score; not stated upstream | medium |
| empty `results` rule | ADR-0002; SAD §8 Evidence | high |
| progress lines | SAD §8 Progress; `scripts/lib/qmd-process.mjs` | high |
| progress interval of at most 15 s | chosen here so the skill can relay within 30 s (AC-10) | medium |
| exit codes | `scripts/lib/cli.mjs`; vault-setup contract | high |
| existing codes (`cli.usage`, `vault.*`, `models.missing`, `index.foreign_collections`) | shipped scripts | high |
| new codes (`search.*`, other `index.*`) | naming convention `module.error_name`, proposed here | medium |

## B. Drift checklist

1. **Command ↔ story** ✓ (no data model, so checked against spec §4): the one command serves US-01 to
   US-06. US-05's explanation of how notes relate is skill judgement, not command output.
2. **Error code ↔ repo error definition** ✓ with a note: the repo has no error registry; codes are
   raised inline as `CliError`. Existing codes match; new ones are this contract's proposal.
3. **Validation ↔ constraint** ✓: at most 5 results and a non-blank thought; no schema constraint
   applies.
4. **Contract ↔ sequence** ✓: flow 1 `any check fails` covers steps 2 to 5 of the order of work;
   `refresh, coverage or evidence fails` covers steps 6 to 8 and their codes; the Owner's agree and
   decline branches are in the skill table; flow 2 covers progress and refresh failure. Usage errors
   (exit `2`) are caller mistakes and have no flow.

### Acceptance criteria coverage

| AC | Covered by |
|---|---|
| AC-01, AC-02 | `results`; the 80 % target is a test (SAD §10 QG-4), not a contract rule |
| AC-03 | order of work, step 6 |
| AC-04 | failure table; skill table |
| AC-05 | steps 5, 7, 8; `index.wrong_model`, `index.incomplete_vectors`, `search.not_proven` |
| AC-06, AC-06b | skill table only; no command is run or changed |
| AC-07 | `search.not_ready` |
| AC-08, AC-09 | `results`; skill table |
| AC-10 | progress |

## C. Open questions and follow-ups

| # | Question | Default until answered | Owner | Due |
|---|---|---|---|---|
| OQ-1 | When search refuses with `vault.linked_folder`, may the agreed word search read through that link? The spec refuses the link for search and says nothing about word search. | Word search skips linked folders | `specify` (neskor) | before the contract is finalized |

- The shipped progress interval is 30 s (`scripts/lib/qmd-process.mjs`); `search` needs 15 s or less.
- The shipped `vault.linked_folder` message says "setup writes only inside the vault"; its wording
  should also fit search.
