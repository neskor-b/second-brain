---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
---

# 0001 — Give review its own skill that reuses the base skill's rules

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor, design session

## Context

The base `zettelkasten` skill describes Learning review in its description and in a few lines of
`references/workflows.md`. The spec makes the review command the one source of review behaviour
(spec §1), while vault resolution, approval before writes and related-note search stay the same for
every command.

## Decision drivers

- A review asked for in ordinary words follows the same rules as one asked for by the command (AC-08).
- Vault detection, approval and related-note search must not differ between commands (AC-04, AC-15, AC-16).
- One skill folder per capability ([ADR-0002](../../../adr/0002-skills-first-plugin-with-shared-skills-tree.md)).

## Considered options

1. **Own skill, with a handoff line in the base skill** — `skills/review/` owns the review rules and reads the base skill for the common ones; the base skill drops review from its description and points to it.
2. **Own skill, no handoff** — the base skill says nothing about review; only the new skill's description routes the request.
3. **Self-contained skill** — `skills/review/` copies the vault, approval and search rules it needs.

## Decision outcome

**Chosen:** option 1. If the base skill is already loaded when the Owner says "quiz me", the handoff
line still leads to the review rules, and no common rule exists in two places.

The boundary: a rule about reviewing lives in `skills/review/`; a rule that applies to any change of a
note lives in the base skill. Re-confirming an Accepted note after its wording changes (AC-17) is of
the second kind, so it goes into the base skill although the review is where it first came up.

## Consequences

**Positive**
- Review rules have one source, and common rules are written once.
- AC-17 also covers changes made outside a review.

**Negative**
- The review skill depends on a sibling folder: a rewrite of the base skill can break it.
- A review loads two skill files.

**Neutral**
- Later commands can reuse the base rules the same way.

## Links

- Spec: [spec.md](../spec.md)
- SAD: [sad.md](../sad.md) §4
- Related ADR: [0002](0002-identify-difficulties-record-entries-by-note-id.md)
