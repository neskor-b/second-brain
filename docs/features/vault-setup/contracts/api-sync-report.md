---
status: Draft
feature: vault-setup
updated_at: "2026-12-22"
---

# API sync report — vault-setup

Contract: [`cli.md`](./cli.md). `data-model.md` is absent: a legal skip, because the plugin has no
datastore and no migrations (architecture map §Datastores). There is no existing schema either, so
origins point to the spec, SAD and ADRs. No async flows, so no `events.md`.

## A. Field origins

| schema_path | origin | confidence |
|---|---|---|
| *.vault (argument and result) | SAD §8 Vault path | high |
| check.prerequisites.ok, .missing[].name | AC-09; architecture map §Constraints; ADR-0003 (Node 22.13) | high |
| check.prerequisites.missing[].howToGet | AC-09 | high |
| check.models.missing[] | SAD §8 Search settings (three models); ADR-0003 | high |
| check.models.downloadBytes, download.downloadBytes | SAD §8 Download; model files measured 2026-12-22 (2.56 GB) | high |
| check.index | SAD §8 Plan before approval | high |
| plan.kind | AC-01, AC-07 | high |
| plan.state, apply.state, trial.state | SAD §8 Vault marker | high |
| plan.create[], apply.created[] | AC-01; SAD §8 Folder rules, Vault marker | high |
| plan.settings.action, .diff, apply.rewritten[] | AC-07; SAD §8 Search settings | high |
| apply --rewrite-settings | design choice made here to enforce AC-07 | medium |
| plan.agreements, plan.styleProfile (.path) | AC-01, AC-13; file names not fixed anywhere | low |
| plan.agreements.exists, plan.styleProfile.exists | AC-13; SAD §8 Vault marker | high |
| download.downloaded[] | SAD §6 flow 1 | medium |
| rebuild.rebuilt | SAD §6 repair flow | medium |
| trial.embeddingModel | ADR-0003 | high |
| error codes | naming convention `module.error_name`, proposed here | medium |

## B. Drift checklist

1. **Command ↔ story** ✓ (no data model or schema, so checked against spec §4): every command maps to
   a story and an AC (table in `cli.md`); `version` already exists.
2. **Error code ↔ repo** ✓: no error registry in the repo; `scripts/lib/cli.mjs` carries a message
   only. Codes are this contract's proposal and go in the message prefix.
3. **Validation ↔ constraint** ✓ against SAD §8. One source conflict: OQ-1.
4. **Contract ↔ sequences** ✗ (supporting): OQ-3 and OQ-4.

## C. Coverage

| AC | Covered by |
|---|---|
| AC-01 | `plan`, `apply` (empty style profile is skill content) |
| AC-02, AC-03 | `trial` |
| AC-04 | `check` and `plan` are read-only; declined proposal rule |
| AC-05, AC-06 | `vault.not_empty`, `vault.nested` |
| AC-07 | `check`, `plan`, `apply`, `rebuild`, `trial` |
| AC-08 | `apply` marker-first, `download`, `trial` |
| AC-09 | `check` |
| AC-10 | generated search settings; search rule under "Not in this contract" |
| AC-11, AC-12 | skill content, no command |
| AC-13 | `plan.agreements.exists`; comparing the content is the skill's job |

## D. Findings and open questions

Resolved:

- Declined rewrite on a `ready` vault (flagged open in SAD §6). Owner's decision, 2026-12-22: keep the
  marker; search commands check the settings and the index model on use.

Open:

- [ ] OQ-1: spec §8 says state about 2.9 GB, SAD §8 says about 2.6 GB (measured). The contract uses
  the measured size; 2.9 GB included a fourth model the vault does not use. — owner: specify, due:
  before the contract is finalized
- [ ] OQ-2: the file names of the agreements and style profile are fixed nowhere. — owner: design,
  due: before the contract is finalized
- [ ] OQ-3: SAD §6 "Search over a ready vault" checks the marker and settings, not the index model.
  — owner: sequences, due: before the contract is finalized
- [ ] OQ-4: no §6 branch shows `vault.bad_path`, `vault.bad_marker`, `vault.write_failed`,
  `vault.not_vault` or `models.missing`. They are script guards. — owner: sequences, due: before the
  contract is finalized
