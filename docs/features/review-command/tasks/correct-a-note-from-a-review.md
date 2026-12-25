---
id: T7
title: "Add proposing a correction to a note from a review"
layer: "app"
deps: [T4, T8]
blocks: []
acs: ["AC-15", "AC-16"]
files_hint: ["skills/review/SKILL.md", "tests/review-skill.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Add proposing a correction to a note from a review

## Place in the sequence

- **Blocked by:** T4 — Add the rules for comparing the Attempt with the note, T8 — Require re-confirmation when an Accepted note changes its claim or explanation · **Blocks:** — · **Wave:** after T4 and T8: it starts at a comparison and relies on the re-confirmation rule.
- **Lane:** shares `skills/review/SKILL.md`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be offered a correction when the note is wrong or incomplete
> **So that** I do not learn a mistake
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task delivers that offer.

## Inlined context

>     Note over Owner,Review: the comparison shows the note is wrong or incomplete
>     Review->>Scripts: searches related notes
>
> — `sad.md §6, critical flow 3, abridged` · full text: [sad.md](../sad.md)

>             Note over Owner,Review: no word search and no new note, the proposal says no related-note search ran
>
> — `sad.md §6, critical flow 3, verbatim` · full text: [sad.md](../sad.md)

>     Note over Owner,Review: for an Accepted note whose claim or explanation changes, the proposal includes removing its profile record
>
> — `sad.md §6, critical flow 3, verbatim` · full text: [sad.md](../sad.md)

> The boundary: a rule about reviewing lives in `skills/review/`; a rule that applies to any change of a
> note lives in the base skill.
>
> — `adr/0001, Decision outcome, abridged` · full text: [adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md](../adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md)

> **Hard rule:** | Write safety | 0 files changed without an approved Proposal |
>
> — `spec.md §6, NFR Write safety, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** Change outside what was approved: application settings, the vault marker and search settings are left alone.
>
> — `spec.md §6.1, abuse case 3, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-15 — authorization

> **Given** the comparison shows that the note is wrong or incomplete\
> **When** the agent names the difference\
> **Then** it proposes a change showing the current text and its replacement, and the note stays as it is unless the Owner approves
>
> — `spec.md §5, AC-15, verbatim` · full text: [spec.md](../spec.md)

### AC-16 — cross-context

> **Given** a correction comes out of a review\
> **When** the agent prepares its Proposal\
> **Then** it follows the same related-note search rule as any other change to a note, including asking before falling back to word search
>
> — `spec.md §5, AC-16, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/review/SKILL.md`, add the correction: when the comparison shows the note is wrong or incomplete, propose a change with current text and replacement; the note stays unless approved.
- [ ] Point to the base skill for related-note search (including asking before word search), the re-read before writing and the Accepted-note rule from T8; copy none of them. State that a declined word search leaves the correction proposal possible, saying no related-note search ran.
- [ ] Extend the referenced-sections check and add the tests in `tests/review-skill.test.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| Proposal not approved | Note stays as it is |
| Search cannot run, Owner declines word search | Correction of the existing note is still proposed, saying no related-note search ran; no new note |
| Affected text changed since the proposal | Nothing written; new proposal (base rule) |
| Note is an Accepted note | Base re-confirmation rule applies (T8) |

## Definition of Done

- [ ] the new checks for AC-15 and AC-16 in `tests/review-skill.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
