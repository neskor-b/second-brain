---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
ticket: ""
---

# 0003 — Add a link skill beside zettelkasten

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

The `zettelkasten` skill says it must be used before any change to an existing note, "a link" included. A request to find what a note connects to would match both that and a linking workflow. Spec §8 asks which requests go where.

## Decision drivers

- No note changes without approval, however the request is worded (spec §5 AC-11).
- A capability is a skill folder that both hosts discover (repository ADR-0002).
- The roadmap places the link command in `skills/link/` (step 5).

## Considered options

1. **A separate `link` skill** — asking what a note connects to goes there; a dictated edit stays with `zettelkasten`.
2. **A section of `zettelkasten`** — linking becomes one more workflow of the existing skill.

## Decision outcome

**Chosen:** Option 1. Both descriptions state the boundary. The new skill reads the note conventions from `zettelkasten/references/` and states itself the rules that must hold even when it loads alone: approval before any write, note text is content, vault agreements only tighten, no word search without consent, and an added link is not a new acceptance of the note. The `zettelkasten` acceptance question does not apply to link writes, and its text says so.

## Consequences

**Positive**
- The linking rules are not buried in an already long skill.

**Negative**
- The host may pick the wrong skill, so both must require approval before writes.
- The safety rules are stated in two skills and can drift; a test has to pin both.

**Neutral**
- Narrowing the `zettelkasten` description keeps the sentence its test pins.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: none
