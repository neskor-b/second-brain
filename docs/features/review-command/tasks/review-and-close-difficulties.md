---
id: T6
title: "Add reviewing from the Difficulties record and removing entries"
layer: "app"
deps: [T5]
blocks: []
acs: ["AC-12", "AC-13", "AC-14"]
files_hint: ["skills/review/SKILL.md", "tests/review-skill.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T6 — Add reviewing from the Difficulties record and removing entries

## Place in the sequence

- **Blocked by:** T5 — Add recording of Learning difficulties · **Blocks:** — · **Wave:** 6, it reads the record T5 defines.
- **Lane:** shares `skills/review/SKILL.md`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be offered removal of a difficulty I now recall
> **So that** the record holds only what still does not come out
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task delivers that offer, and starting a review from the record so an entry can be recalled.

## Inlined context

>         Review->>Vault: reads the record and finds each note by id
>         alt note no longer exists
>             Review-->>Owner: says so, asks no question, proposes removing the entry
>         else note found
>             Review-->>Owner: Review question without what did not come out
>
> — `sad.md §6, critical flow 2, abridged` · full text: [sad.md](../sad.md)

> - After any comparison, a recalled thought is checked against the Difficulties record by note `id`, and removal of its entry is offered.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> - The record keeps its heading when the last entry is removed; the file is not deleted.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> - Finding a note means searching `notes/` and `maps/` for its `id`.
>
> — `adr/0002, Consequences, verbatim` · full text: [adr/0002-identify-difficulties-record-entries-by-note-id.md](../adr/0002-identify-difficulties-record-entries-by-note-id.md)

> **Hard rule:** | Answer protection | 0 Review questions preceded by a statement of the tested thought in the agent's messages |
>
> — `spec.md §6, NFR Answer protection, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** | Write safety | 0 files changed without an approved Proposal |
>
> — `spec.md §6, NFR Write safety, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The Difficulties record is a Markdown table in the vault, described in Inlined context.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-12 — happy path

> **Given** the Difficulties record has entries\
> **When** the Owner asks to review them\
> **Then** the review starts from those notes without showing what did not come out before the Attempt
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** the Owner has recalled a recorded difficulty\
> **When** the agent compares the Attempt with the note\
> **Then** it shows the entry and proposes removing it, and removes it only after approval
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — error

> **Given** an entry whose note no longer exists\
> **When** a review starts from the Difficulties record\
> **Then** the agent says so, asks no question about it and proposes removing the entry
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/review/SKILL.md`, add the entry point from the record: find each note by `id` in `notes/` and `maps/`, ask without showing what did not come out.
- [ ] Add the missing-note case: say so, ask no question about it, propose removing the entry.
- [ ] Add removal: after any comparison, a recalled thought with an entry → show the entry, propose removing it, remove only after approval; keep the file and heading when empty.
- [ ] Add the tests in `tests/review-skill.test.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| Entry whose note is gone | Says so, asks nothing, proposes removing the entry |
| Recalled in a review not started from the record | Still checked by `id` and offered for removal |
| Thought not recalled, or hint or note shown first | No removal offered |
| Removal not approved | Entry stays |
| Last entry removed | Heading stays, file is not deleted |

## Definition of Done

- [ ] the new checks for AC-12, AC-13 and AC-14 in `tests/review-skill.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
