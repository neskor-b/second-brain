---
id: T6
title: "Name explanatory forms and require 3 accepted examples per form"
layer: "app"
deps: ["T5"]
blocks: ["T7"]
acs: ["AC-10"]
files_hint: ["skills/zettelkasten/references/style-calibration.md", "skills/zettelkasten/SKILL.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T6 — Name explanatory forms and require 3 accepted examples per form

## Place in the sequence

- **Blocked by:** T5 — Ask for acceptance and recording in one question after a write · **Blocks:** T7 — Apply Direct mode only on request and define the trial note · **Wave:** 6.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** the agent to write notes in my style once it has enough accepted examples
> **So that** I spend less effort on forms it already knows
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task makes readiness countable and the same on both hosts.

## Inlined context

> **Chosen:** the fixed list, written in the vault's language in the profile and matched by meaning. A thought that fits no form gets no Direct mode until the list is extended.
> The forms: mechanism, comparison, procedure, decision, claim.
>
> — `adr/0002, Considered options and Decision outcome, abridged` · full text: [adr/0002-name-explanatory-forms-from-a-fixed-list.md](../adr/0002-name-explanatory-forms-from-a-fixed-list.md)

> Accepted notes are counted from the rows of the profile's accepted table, without the trial note; the counter follows the rows.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:** Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
>
> — `sad.md §2, Conventions, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read [spec.md](../spec.md), [sad.md](../sad.md) or [adr/](../adr/) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-10 — domain invariant

> **Given** there are fewer than 10 Accepted notes, or fewer than 3 accepted examples of the explanatory form asked for
> **When** the Owner asks for Direct mode
> **Then** the agent says what is missing and stays in Guided mode
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add failing tests — `tests/skill-references.test.mjs`
- [x] Add the forms, the 3-example minimum and the counting rule — `skills/zettelkasten/references/style-calibration.md`
- [x] Put the 3-example minimum in the Direct mode gate — `skills/zettelkasten/SKILL.md`

## Edge cases

| Case | Behaviour |
|---|---|
| 2 accepted examples of the form | Says what is missing, stays Guided |
| Thought fits no form | No Direct mode for it |
| Counter disagrees with the rows | Rows win |

## Definition of Done

- [x] skill-text tests find the five forms, the minimum and the counting rule
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
