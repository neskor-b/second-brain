---
id: T7
title: "Apply Direct mode only on request and define the trial note"
layer: "app"
deps: ["T6"]
blocks: ["T8"]
acs: ["AC-10b", "AC-11"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/style-calibration.md", "skills/zettelkasten/references/workflows.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T7 — Apply Direct mode only on request and define the trial note

## Place in the sequence

- **Blocked by:** T6 — Name explanatory forms and require 3 accepted examples per form · **Blocks:** T8 — Add skill-text tests for criteria the skill already meets · **Wave:** 7.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** the agent to write notes in my style once it has enough accepted examples
> **So that** I spend less effort on forms it already knows
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task keeps Guided mode the default even after Direct mode opens.

## Inlined context

> Direct mode only on explicit request, for one request, with 3 accepted examples of the form and the trial note
>
> — `sad.md §5, change table, row SKILL.md, abridged` · full text: [sad.md](../sad.md)

> A trial note the Owner does not accept is revised or removed through a new Proposal; Direct mode stays closed.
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

### AC-10b — happy path

> **Given** there are 10 Accepted notes and at least 3 accepted examples of the explanatory form, and only the accepted trial note is missing
> **When** the Owner asks for Direct mode
> **Then** the agent proposes a trial note written from a source without the Owner's explanation, the one such note allowed before Direct mode is open, and only the Owner's explicit acceptance of it opens Direct mode for the forms it covers
>
> — `spec.md §5, AC-10b, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — happy path

> **Given** all three conditions hold
> **When** the Owner explicitly asks for a note without giving their own explanation and approves the Proposal
> **Then** the note is written in the evidenced style, without claiming the Owner explained or mastered it, and the next request starts in Guided mode again
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add failing tests — `tests/skill-references.test.mjs`
- [x] State explicit request and one-request scope — `skills/zettelkasten/SKILL.md`
- [x] Update Direct mode steps — `skills/zettelkasten/references/workflows.md`
- [x] Define the trial note: from a source, no explanation, not counted, revise or remove if refused — `skills/zettelkasten/references/style-calibration.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Ready, but no explicit request | Guided mode |
| Only the trial is missing | Propose a trial note |
| Trial refused | Revise or remove by Proposal; stays closed |

## Definition of Done

- [x] skill-text tests find the request and trial rules
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
