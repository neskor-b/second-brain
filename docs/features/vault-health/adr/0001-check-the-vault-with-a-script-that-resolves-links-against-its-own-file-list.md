---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
ticket: ""
---

# 0001 — Check the vault with a script that resolves links against its own file list

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

The health check must find every broken and ambiguous link and every orphan note, raise no false alarm, say what it could not read, and change nothing. Something has to read the notes and decide where each link leads.

## Decision drivers

- "Health check duration ≤ 5 s for a vault of 1,000 notes", "Files changed by a check: 0", "False findings on valid writing: 0", "Seeded problems found: 100%" (spec §6).
- A link leading outside the vault is reported as broken and the outside place is not read (spec §6.1).
- Scripts own deterministic mechanics and have no runtime dependencies (repository ADR-0001, ADR-0002).

## Considered options

1. **Own script** — one walk lists every file and reads every note; links are resolved only against that list.
2. **Obsidian CLI** — ask the running app for unresolved links and orphans.
3. **The agent reads the notes** and judges the links itself.

## Decision outcome

**Chosen:** Option 1. The Obsidian CLI needs the app to be running and its orphan means "no incoming links", which is not ours. An agent reading every note cannot promise complete and repeatable results. A link target is never looked up on disk, only in the file list, so nothing outside the vault can be read through a link.

## Consequences

**Positive**
- Every rule (what a link is, what counts as code, how names match) is code that tests can check.
- The check works with Obsidian closed and without search.

**Negative**
- The plugin carries its own reading of Obsidian link rules, which can differ from the app in cases no test covers.

**Neutral**
- The link parser lives in `scripts/lib/`, so another command can reuse it.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception]]
