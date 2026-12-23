---
id: T9
title: "Write the headless scenarios and their temporary vault setup"
layer: "docs"
deps: []
blocks: ["T10"]
acs: ["AC-05", "AC-07", "AC-10", "AC-12"]
files_hint: ["docs/features/zettelkasten-skills/verification.md"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T9 — Write the headless scenarios and their temporary vault setup

## Place in the sequence

- **Blocked by:** nothing · **Blocks:** T10 — Run the headless scenarios and record the results · **Wave:** 1.
- **Lane:** shares `verification.md` between T9 and T10.

## Why (user story)

> **As a** Owner
> **I want** to see and approve what will change before it changes
> **So that** my text is not lost or rewritten without my knowledge
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** the agent to write notes in my style once it has enough accepted examples
> **So that** I spend less effort on forms it already knows
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task fixes what the one-off run checks before the rules are written, so the scenarios are not shaped by the wording.

## Inlined context

> Skill-text tests guard the new rules; key scenarios run once headless on a temporary vault; manual checks stay in the final verification.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> Final verification on a separate test vault: compare changes to notes, maps, sources and system files with the approved list; the search index does not count
>
> — `spec.md §6, Write safety measurement, verbatim` · full text: [spec.md](../spec.md)

> **Hard rule:** Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
>
> — `sad.md §2, Conventions, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read [spec.md](../spec.md), [sad.md](../sad.md) or [adr/](../adr/) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-05 — domain invariant

> **Given** a change would replace or remove text of an existing note
> **When** the agent proposes that change
> **Then** the Proposal shows the existing text that will be replaced or removed together with the text that will replace it, so no wording changes unseen
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the Vault agreements differ from the skill's rules
> **When** the Owner works with the vault
> **Then** the agent says where they differ and follows the agreements, except that they can only tighten, never remove, approval before writes and the three conditions of Direct mode
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-10 — domain invariant

> **Given** there are fewer than 10 Accepted notes, or fewer than 3 accepted examples of the explanatory form asked for
> **When** the Owner asks for Direct mode
> **Then** the agent says what is missing and stays in Guided mode
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — happy path

> **Given** the agent has written a note built on the Owner's explanation
> **When** the write is reported
> **Then** the Owner is asked whether they accept the resulting wording, in a question that also asks to record it in the Style profile; one explicit yes covers both, may name several notes, and makes each count as an Accepted note; a trial note written without the Owner's explanation never counts towards the 10
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Describe four scenarios with prompt, starting vault files and expected result — `docs/features/zettelkasten-skills/verification.md`
- [x] Describe how the temporary vault is built outside the repository; never use the Owner's real vault

## Edge cases

| Case | Behaviour |
|---|---|
| Search is not set up in the temporary vault | Mark it unfinished and expect the warning |
| A headless run cannot answer a question | Expect it to stop at the Proposal |

## Definition of Done

- [x] verification.md lists four scenarios with an observable pass condition each
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
