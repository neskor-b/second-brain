---
id: T1
title: "Show affected and new text in a Proposal and re-read before writing"
layer: "app"
deps: []
blocks: ["T2"]
acs: ["AC-05"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/workflows.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T1 — Show affected and new text in a Proposal and re-read before writing

## Place in the sequence

- **Blocked by:** nothing · **Blocks:** T2 — State the partial-approval rule for links · **Wave:** 1.
- **Lane:** shares `tests/skill-references.test.mjs` with T1–T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to see and approve what will change before it changes
> **So that** my text is not lost or rewritten without my knowledge
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task stops an approved change from removing or rewording text the Owner never saw.

## Inlined context

> Before writing to an existing note, the agent reads it again. If the affected text changed since the Proposal, it writes nothing to that note and proposes again.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> `references/workflows.md`: proposal shape for changes to existing notes; Guided step 5 excludes only the full text of new notes.
>
> — `sad.md §5, change table, abridged` · full text: [sad.md](../sad.md)

> Rules that always apply go into `SKILL.md` — references keep the detail. Each rule is stated once; a reference links to it instead of repeating it.
>
> — `adr/0003, Decision outcome and Consequences, abridged` · full text: [adr/0003-keep-always-on-rules-in-skill-md.md](../adr/0003-keep-always-on-rules-in-skill-md.md)

> Rules are instructions, not code: instructions only, no new script.
>
> — `sad.md §4, strategic choice 2, abridged` · full text: [sad.md](../sad.md)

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

## Checklist

- [x] Add failing tests for the two rules — `tests/skill-references.test.mjs`
- [x] State in Mode and approval that a change to an existing note shows the affected and the replacement text, and that the note is read again before writing — `skills/zettelkasten/SKILL.md`
- [x] Reword Guided step 5 and Proposal shape so only the full text of new notes is left out — `skills/zettelkasten/references/workflows.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Affected text changed after approval | Nothing is written to that note; a new Proposal is shown |
| A new note | Its full text is not required in the Proposal |

## Definition of Done

- [x] skill-text tests find both rules and no line still forbids showing affected text
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
