---
id: T5
title: "Ask for acceptance and recording in one question after a write"
layer: "app"
deps: ["T4"]
blocks: ["T6"]
acs: ["AC-12"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/style-calibration.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T5 — Ask for acceptance and recording in one question after a write

## Place in the sequence

- **Blocked by:** T4 — Define Draft content, disagreement Drafts and promotion · **Blocks:** T6 — Name explanatory forms and require 3 accepted examples per form · **Wave:** 5.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** the agent to write notes in my style once it has enough accepted examples
> **So that** I spend less effort on forms it already knows
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task lets the accepted count grow, without which Direct mode never opens.

## Inlined context

> The question asked after a write names the profile change, so it is the Proposal for that record, and an explicit yes approves it; it is not a write outside a Proposal.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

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

### AC-12 — happy path

> **Given** the agent has written a note built on the Owner's explanation
> **When** the write is reported
> **Then** the Owner is asked whether they accept the resulting wording, in a question that also asks to record it in the Style profile; one explicit yes covers both, may name several notes, and makes each count as an Accepted note; a trial note written without the Owner's explanation never counts towards the 10
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add a failing test — `tests/skill-references.test.mjs`
- [x] Add the question to After writing and reconcile it with the approval rule — `skills/zettelkasten/SKILL.md`
- [x] Say that one yes may name several notes — `skills/zettelkasten/references/style-calibration.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Owner does not answer or says no | The note does not count and the profile is unchanged |
| One yes for several named notes | Each counts |
| Trial note | Never counts towards the 10 |

## Definition of Done

- [x] skill-text test finds the combined question in `SKILL.md`
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
