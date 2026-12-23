---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-22"
feature_size: "S"
ticket: ""
---

# 0002 — Create and repair vaults with a script that plans, then applies after approval

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

Vault setup creates folders, the vault marker, search settings and two text files, and must refuse the wrong folder and never change the Owner's files. Until now the project convention was that scripts only read the vault.

## Decision drivers

- Preservation: 0 notes, agreements or style profiles changed or removed; 0 files removed (spec §6, measured by file comparison in tests).
- Nothing is created, changed or downloaded without approval (spec §5 AC-04).
- Skills own judgement, scripts own deterministic mechanics (repository ADR-0002).

## Considered options

1. **A script with two steps** — one reports what it would do, one does it after approval; the skill writes only the agreements and style profile text.
2. **The agent writes every file** by following the skill's instructions; a script only runs QMD.

## Decision outcome

**Chosen:** Option 1. Refusals, ordering and preservation become code that tests can check with a before-and-after file comparison. The agreements and style profile stay with the skill because they are written in the language of the conversation.

## Consequences

**Positive**
- Folder refusals, marker-first ordering and repair are testable with `node:test`.
- Both hosts create an identical structure.

**Negative**
- The convention narrows from "scripts only read the vault" to "scripts never write notes; vault setup writes system files after approval". One exception: the trial writes a temporary sample into `notes/` and removes it, also on a repeat run that needs no approval. `AGENTS.md` and the architecture map must be updated.
- More code than a prose-only skill.

**Neutral**
- The skill and the scripts share one contract: the JSON plan, which also reports missing models and a wrong or absent index.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0001-keep-search-settings-and-index-in-the-vault-qmd-folder]]; repository `docs/adr/0002`
