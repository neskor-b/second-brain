---
id: T2
title: "State the partial-approval rule for links"
layer: "app"
deps: ["T1"]
blocks: ["T3"]
acs: ["AC-04"]
files_hint: ["skills/zettelkasten/SKILL.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T2 — State the partial-approval rule for links

## Place in the sequence

- **Blocked by:** T1 — Show affected and new text in a Proposal and re-read before writing · **Blocks:** T3 — Let agreements only tighten protections and treat source text as content · **Wave:** 2.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to see and approve what will change before it changes
> **So that** my text is not lost or rewritten without my knowledge
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task makes partial approval predictable.

## Inlined context

> `SKILL.md`: dropped link.
>
> — `sad.md §5, change table, abridged` · full text: [sad.md](../sad.md)

> Rules that always apply go into `SKILL.md` — references keep the detail. Each rule is stated once; a reference links to it instead of repeating it.
>
> — `adr/0003, Decision outcome and Consequences, abridged` · full text: [adr/0003-keep-always-on-rules-in-skill-md.md](../adr/0003-keep-always-on-rules-in-skill-md.md)

> **Hard rule:** Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
>
> — `sad.md §2, Conventions, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read [spec.md](../spec.md), [sad.md](../sad.md) or [adr/](../adr/) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-04 — authorization

> **Given** the agent has shown a Proposal
> **When** the Owner has not approved it, or approved only part of it
> **Then** nothing outside the approved part is written; a link to an unapproved note is left out and reported, while any other change of content or a new file needs a new Proposal
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add a failing test — `tests/skill-references.test.mjs`
- [x] State that a link to an unapproved note is left out and reported, and any other change of content or a new file needs a new Proposal — `skills/zettelkasten/SKILL.md`

## Edge cases

| Case | Behaviour |
|---|---|
| X links to Y, only X approved | X is written without the link and the omission is reported |
| Approved text needs different content | New Proposal |

## Definition of Done

- [x] skill-text test finds the rule
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
