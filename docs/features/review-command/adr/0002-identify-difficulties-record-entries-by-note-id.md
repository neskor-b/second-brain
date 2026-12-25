---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
---

# 0002 — Identify Difficulties record entries by note id

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** design session

## Context

The Difficulties record is one list in the vault's system folder. Each entry has a date, a note and
what did not come out, and must still find its note after a rename (AC-10). The record is a file the
Owner keeps, so changing its shape later means rewriting their data.

## Decision drivers

- AC-10: an entry finds its note after a rename.
- AC-14: an entry whose note is gone is recognised as such.
- Wikilinks use file names, so a rename made outside Obsidian breaks them (base note conventions).

## Considered options

1. **Note `id` plus its path as plain text** — the id finds the note; the path is a readable hint.
2. **Wikilink to the note** — clickable, and updated by Obsidian only when the rename happens in the app.

## Decision outcome

**Chosen:** option 1, in `_system/difficulties.md`, as a table with the columns date, note id, path
and what did not come out. Every note already carries a permanent `id`.

## Consequences

**Positive**
- A rename by any tool keeps the entry valid.
- The record adds no links to the graph, so it cannot hide an orphan note from a later vault-health check.
- `_system/` is outside the search index, so entries never appear as related notes.

**Negative**
- The entry is not clickable in Obsidian.
- The path goes stale after a rename; it is corrected only through a Proposal.

**Neutral**
- Finding a note means searching `notes/` and `maps/` for its `id`.

## Links

- Spec: [spec.md](../spec.md)
- SAD: [sad.md](../sad.md) §4
- Related ADR: [0001](0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md)
