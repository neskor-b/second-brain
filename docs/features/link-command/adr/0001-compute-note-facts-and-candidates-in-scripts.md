---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
ticket: ""
---

# 0001 — Compute note facts and candidates in scripts

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

To propose connections for a named note, something has to find the note, take out its thought, list what it is already linked with in both directions, split a long note and search each part. The existing search takes one short thought as text and knows nothing about notes. No code in the repository reads links, aliases or note bodies.

## Decision drivers

- Already linked notes are never proposed, whatever the direction of the link (spec §5 AC-05).
- A long note is covered in full, or the missing part is named (spec §5 AC-09).
- Candidates are checked by an automated test on a linked fixture vault (spec §6).
- Skills own judgement, scripts own deterministic mechanics (repository ADR-0002); QMD is reached only through `scripts/qmd.mjs` (repository ADR-0003).

## Considered options

1. **Scripts do the mechanics** — one command without search returns the facts about a note, one command searches for its candidates.
2. **The skill assembles it** — the agent reads the notes itself, finds the links and calls the existing search once per part.

## Decision outcome

**Chosen:** Option 1. Link direction, exclusion and splitting become code that tests can check, instead of instructions the agent may skip.

- `scripts/notes.mjs` (no QMD): the note matching a name or alias, its sections, the notes linked with it in either direction and the navigation notes; content fingerprints of the files it is given, and a later check of which of them changed. It never follows a file-system link and does not refuse a linked top-level folder, so it works when search cannot.
- `scripts/qmd.mjs related <vault>`: the same vault checks, one refresh, one query per part of the note, exclusions applied. A note with no thought text is a successful "nothing to search" result.
- Shared parsing lives in `scripts/lib/`.

Note headings are written in the Owner's language, so no script can tell which section holds connections or sources. The agent names those headings from the facts and passes them to `related`, which cuts them and the properties from the searched text.

## Consequences

**Positive**
- Exclusion and splitting are the same in both hosts and are tested without a model.
- The facts are available when search cannot run, so word search also leaves out linked notes.

**Negative**
- The plugin now parses links and aliases itself and can differ from the note application on unusual forms.
- Which headings to skip still depends on the agent reading them correctly.

**Neutral**
- The roadmap's vault-health step can reuse the link parsing.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0002-exclude-linked-notes-after-a-full-depth-query]]
