---
id: T5
title: "Add recording of Learning difficulties"
layer: "app"
deps: [T4]
blocks: [T6, T9]
acs: ["AC-10", "AC-11"]
files_hint: ["skills/review/SKILL.md", "tests/review-skill.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Add recording of Learning difficulties

## Place in the sequence

- **Blocked by:** T4 — Add the rules for comparing the Attempt with the note · **Blocks:** T6 — Add reviewing from the Difficulties record and removing entries, T9 — Hand review requests from the base skill to the review skill · **Wave:** 5, it records what a comparison exposed.
- **Lane:** shares `skills/review/SKILL.md`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to have a Learning difficulty recorded when I ask
> **So that** a later review can start from it
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task delivers the recording itself; reviewing from the record is T6.

## Inlined context

> **Chosen:** option 1, in `_system/difficulties.md`, as a table with the columns date, note id, path
> and what did not come out. Every note already carries a permanent `id`.
>
> — `adr/0002, Decision outcome, verbatim` · full text: [adr/0002-identify-difficulties-record-entries-by-note-id.md](../adr/0002-identify-difficulties-record-entries-by-note-id.md)

>     opt Owner asks to record
>         Review-->>Owner: proposal with date, note and what did not come out per entry
>         alt approved
>             Owner->>Review: approves
>             Review->>Vault: creates the record if absent and adds those entries
>         else not approved
>             Review-->>Owner: nothing recorded
>         end
>     end
>
> — `sad.md §6, critical flow 2, abridged` · full text: [sad.md](../sad.md)

> - The Difficulties record is not a note: a change to it needs a Proposal but no related-note search.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:** | Write safety | 0 files changed without an approved Proposal |
>
> — `spec.md §6, NFR Write safety, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** Silent record of what the Owner does not know: nothing is recorded unless asked and approved.
>
> — `spec.md §6.1, abuse case 2, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The Difficulties record is a Markdown table in the vault, described in Inlined context.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-10 — happy path

> **Given** the Owner asks to record one or more Learning difficulties\
> **When** the Owner approves the Proposal showing each entry with its date, note and what did not come out\
> **Then** exactly those entries are added to the Difficulties record, which is created with the first one, and each entry still finds its note after a rename
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — authorization

> **Given** the Owner has not asked for recording, or has not approved the Proposal\
> **When** the review ends\
> **Then** nothing is recorded
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/review/SKILL.md`, add the record: `_system/difficulties.md`, a table with date, note id, path and what did not come out; created with the first entry; current difficulties only; entries are found by `id`.
- [ ] Add the recording rule: only when the Owner asks; a Proposal lists each entry; only the approved entries are added; no related-note search; nothing recorded without the request and the approval.
- [ ] Add the tests in `tests/review-skill.test.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| Owner did not ask | Nothing recorded |
| Proposal not approved | Nothing recorded |
| Only some entries approved | Exactly those are added |
| No record file yet | Created with the first approved entry |
| Note renamed later | Entry still found by `id`; a stale path is corrected only through a Proposal |

## Definition of Done

- [ ] the new checks for AC-10 and AC-11 in `tests/review-skill.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
