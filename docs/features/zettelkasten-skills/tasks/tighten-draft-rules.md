---
id: T4
title: "Define Draft content, disagreement Drafts and promotion"
layer: "app"
deps: ["T3"]
blocks: ["T5"]
acs: ["AC-02b", "AC-08", "AC-09"]
files_hint: ["skills/zettelkasten/references/notes.md", "skills/zettelkasten/references/workflows.md", "skills/zettelkasten/SKILL.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Define Draft content, disagreement Drafts and promotion

## Place in the sequence

- **Blocked by:** T3 — Let agreements only tighten protections and treat source text as content · **Blocks:** T5 — Ask for acceptance and recording in one question after a write · **Wave:** 4.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to explain a thought in my own words and get it saved as linked notes
> **So that** the vault holds what I understand
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** to save a partial explanation as a Draft with its open question
> **So that** I can finish it later without it passing as settled
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task defines what a Draft holds and how it stops being one.

## Inlined context

> a Draft with claim and objection side by side; the "rejected explanation" label applies only to an error the Owner agrees is one; a Draft may hold the Owner's question alone; promotion also removes the resolved question
>
> — `sad.md §5, change table, row references/notes.md, verbatim` · full text: [sad.md](../sad.md)

> `references/workflows.md`: a topic alone is not saved as a Draft. `SKILL.md`: unresolved disagreement becomes a Draft.
>
> — `sad.md §5, change table, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
>
> — `sad.md §2, Conventions, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read [spec.md](../spec.md), [sad.md](../sad.md) or [adr/](../adr/) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02b — error

> **Given** the agent has discussed a mistake or an uncheckable claim and the Owner still disagrees
> **When** the Owner asks to save it
> **Then** it can be saved only as a Draft that shows the Owner's claim and the agent's objection side by side with any sources, neither recorded as established
>
> — `spec.md §5, AC-02b, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — happy path

> **Given** a thought has an open question and at least an explanation or question in the Owner's own words; a topic alone is not enough
> **When** the Owner approves saving it as a Draft
> **Then** the note keeps the Owner's partial explanation and the open question, and is marked as a draft
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — domain invariant

> **Given** a Draft whose open question has an answer, found by the Owner or the agent, in wording the Owner has agreed to
> **When** the Owner approves promoting it
> **Then** it becomes permanent with the same identifier and location, and the resolved question and warnings are removed
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add failing tests — `tests/skill-references.test.mjs`
- [x] Rewrite Drafts and revision — `skills/zettelkasten/references/notes.md`
- [x] Add the topic-only rule — `skills/zettelkasten/references/workflows.md`
- [x] State the disagreement outcome — `skills/zettelkasten/SKILL.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Owner disagrees with a correction | Draft with both positions, neither established |
| Only a topic given | Nothing is saved |
| Only the Owner's question given | It can be a Draft |

## Definition of Done

- [x] skill-text tests find the disagreement, minimum-content and promotion rules
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
