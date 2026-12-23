---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-22"
feature_size: "S"
ticket: ""
---

# 0001 — Keep the search settings and index in the vault's `.qmd/` folder

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

Vault setup has to create search settings (which folders QMD indexes, with which models) and an index. The repository ADR-0003 left their location to this feature. Every later feature that searches reads them from that place.

## Decision drivers

- Self-containment: 0 records about a particular vault kept outside it (spec §6).
- A moved vault must be repairable by running setup again (spec §5 AC-07).
- The chosen model must really be applied (spec §2).

## Considered options

1. **`.qmd/` at the vault root** — QMD's own project-local layout, found by walking up from the working folder.
2. **`_system/qmd/`** — all plugin files in one folder, with QMD pointed at it through `QMD_CONFIG_DIR` and `INDEX_PATH` (not verified).

QMD's global store is not an option: it records the vault path outside the vault.

## Decision outcome

**Chosen:** Option 1. A probe with QMD 2.9.0 showed that nothing is written outside the vault, that the collection path `.` and document paths are relative, and that search works after the folder is moved.

## Consequences

**Positive**
- Self-containment and the moved-vault case need no plugin code of their own.
- The folder is hidden, so the note application does not show it.
- Running `qmd` by hand inside the vault finds the same index.

**Negative**
- QMD applies a non-default model from a project-local config only when trusted, so every plugin call must set `QMD_TRUST_LOCAL_CONFIG=1`.
- Trust also covers shell hooks and outside paths in that file, so the scripts must check the file before running QMD on it.
- A second hidden folder exists beside `_system/`.

**Neutral**
- Moving the index elsewhere later means a re-embed, not a data migration.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0003-prove-the-search-model-from-the-index-and-a-trial-search]]; repository `docs/adr/0003`
