---
id: T8
title: "Add skill-text tests for criteria the skill already meets"
layer: "tests"
deps: ["T7"]
blocks: ["T10"]
acs: ["AC-01", "AC-02", "AC-03", "AC-06", "AC-06b", "AC-13", "AC-14", "AC-15"]
files_hint: ["tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Add skill-text tests for criteria the skill already meets

## Place in the sequence

- **Blocked by:** T7 — Apply Direct mode only on request and define the trial note · **Blocks:** T10 — Run the headless scenarios and record the results · **Wave:** 8.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to explain a thought in my own words and get it saved as linked notes
> **So that** the vault holds what I understand
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** to see and approve what will change before it changes
> **So that** my text is not lost or rewritten without my knowledge
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** Navigation notes and Source records when they are useful
> **So that** I can find a line of thought and where it came from
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** to be asked to recall or apply a thought before seeing it
> **So that** I learn what I actually remember
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task protects the existing behaviour from being lost in the rewrite.

## Inlined context

> The other criteria are already met by the shipped text and stay unchanged.
>
> — `sad.md §5, after the change table, verbatim` · full text: [sad.md](../sad.md)

> Skill-text tests guard the new rules; key scenarios run once headless on a temporary vault; manual checks stay in the final verification.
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

### AC-01 — happy path

> **Given** the Owner has explained a thought in their own words in a vault
> **When** the Owner approves the Proposal
> **Then** exactly the listed notes are written, each with a permanent identifier, type and status, and any links lead to existing notes or notes of the same approval, each explained, and the agent reports what was written and what was left out
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 — error

> **Given** the Owner's explanation contains a central mistake
> **When** the Owner asks to save it
> **Then** the agent explains the mistake and discusses it before proposing a corrected wording, and does not record the mistake as true
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — error

> **Given** the Owner cannot yet explain a thought
> **When** the Owner asks for a note about it
> **Then** the agent helps with a question, example or experiment, or offers a Draft, and never presents its own explanation as the Owner's
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — cross-context

> **Given** the folder is not a vault
> **When** the Owner asks to save a thought
> **Then** no note is written and the Owner is offered vault setup
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-06b — cross-context

> **Given** an Unfinished vault
> **When** the Owner asks to save a thought
> **Then** the Owner is told that search is not proven yet and that running vault setup again finishes it, and the note can still be saved through an approved Proposal
>
> — `spec.md §5, AC-06b, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** a cluster of thoughts or a source worth returning to
> **When** the Owner approves a Navigation note or Source record
> **Then** it is saved with real links and explained routes, or with title, locator and version, without copying full source text
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — error

> **Given** a source cannot be read
> **When** the Owner asks to work from it
> **Then** the agent says so and uses the supplied text without claiming it was verified
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

### AC-15 — happy path

> **Given** the vault holds notes on a subject
> **When** the Owner asks for a Learning review
> **Then** the agent asks for recall, prediction or application before showing the explanation, and records learning difficulties only if asked
>
> — `spec.md §5, AC-15, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Add one assertion per listed criterion against the shipped wording — `tests/skill-references.test.mjs`
- [x] If a criterion has no wording to match, report it instead of editing the skill

## Edge cases

| Case | Behaviour |
|---|---|
| A criterion turns out not to be met | Report it; do not weaken the test |
| Text is re-wrapped | Tests match on whitespace-collapsed text |

## Definition of Done

- [x] each listed criterion has an assertion that fails when its sentence is removed
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
