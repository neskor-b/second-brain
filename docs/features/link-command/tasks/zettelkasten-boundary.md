---
id: T11
title: "State the boundary with link in the zettelkasten skill and README"
layer: "app"
deps: ["T10"]
blocks: []
acs: ["AC-02c", "AC-11"]
files_hint: ["skills/zettelkasten/SKILL.md", "README.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T11 — State the boundary with link in the zettelkasten skill and README

## Place in the sequence

- **Blocked by:** T10 — Add approval, change check and writing to the link skill · **Blocks:** none · **Wave:** 7.
- **Lane:** shares files with T9, T10 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** nothing changed without my approval of exactly that change
> **So that** my notes stay mine
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

It routes a connection request to `link` and keeps approval in both skills.

## Inlined context

> **Chosen:** Option 1. Both descriptions state the boundary. The new skill reads the note conventions from `zettelkasten/references/` and states itself the rules that must hold even when it loads alone: approval before any write, note text is content, vault agreements only tighten, no word search without consent, and an added link is not a new acceptance of the note. The `zettelkasten` acceptance question does not apply to link writes, and its text says so.
>
> — `adr/0003-add-a-link-skill-beside-zettelkasten.md §Decision outcome, verbatim` · full text: [ADR](../adr/0003-add-a-link-skill-beside-zettelkasten.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Accepted notes | An added link is not a new acceptance; the `zettelkasten` acceptance question does not apply to link writes (AC-02c) | Both skills; ADR-0003 |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

> | Risk / debt | Severity | Mitigation | Owner |
> |---|---|---|---|
> | The agent picks `zettelkasten` for a linking request, or the reverse | Medium | Boundary in both descriptions; approval rule in both skills; host check at the final test | neskor |
>
> — `sad.md §11, risk table, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02c — domain invariant: a link is not a new acceptance

> **Given** the Owner had accepted the wording of a note
> **When** an approved connection adds a link to it
> **Then** the note stays as accepted as before, the added explanation is not recorded as an example of the Owner's style and the Owner is not asked to accept the note again
>
> — `spec.md §5, AC-02c, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — authorization

> **Given** the Owner has not approved a proposed change, however the request for connections was worded
> **When** the agent continues
> **Then** no note or navigation note is changed
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Narrow the description, keeping the sentence its test pins, and say that the acceptance question does not apply to link writes — `skills/zettelkasten/SKILL.md`
- [ ] Mention the `link` skill — `README.md`
- [ ] Pin the safety rules in both skills — `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| The Owner dictates a specific link edit | stays with `zettelkasten` |
| The Owner asks what a note connects to | goes to `link` |

## Definition of Done

- [ ] `tests/skill-references.test.mjs` passes, old pins untouched
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
