---
id: T10
title: "Add approval, change check and writing to the link skill"
layer: "app"
deps: ["T4", "T9"]
blocks: ["T11"]
acs: ["AC-02", "AC-02b", "AC-02c", "AC-11", "AC-12"]
files_hint: ["skills/link/SKILL.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Add approval, change check and writing to the link skill

## Place in the sequence

- **Blocked by:** T4 — Add the fingerprint and changed commands, T9 — Write the link skill up to the numbered proposal · **Blocks:** T11 — State the boundary with link in the zettelkasten skill and README · **Wave:** 6.
- **Lane:** shares files with T9, T11 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to see why each connection is proposed and approve them one by one
> **So that** only connections I understand and accept are recorded
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

It records only what the Owner approved, on files that did not change.

## Inlined context

> - **Change detection:** the agent takes a content fingerprint of every file of the proposal before reading it, after related-note search and word search alike. After approval and before the first write, all are checked at once; an item whose named note, other note or navigation note changed, moved or disappeared is not written and is proposed again. After its own writes the agent takes those fingerprints anew, so they do not count as the Owner's changes.
>
> — `sad.md §4, inline decisions, abridged` · full text: [sad.md](../sad.md)

>     U->>C: approves some or all items
>     opt an item is approved with different wording
>         C-->>U: shows the changed item
>         U->>C: approves or declines the changed item
>     end
>     alt no item is approved
>         C-->>U: says nothing was changed
>     else at least one item is approved
>         C->>S: asks which fingerprinted files changed
>         S->>D: reads the files again
>         D-->>S: file contents or missing
>         S-->>C: changed, renamed and deleted files
>         opt an approved item writes to or links such a file
>             C->>C: withholds that item, says what changed and proposes it again
>         end
>         C->>D: writes the other approved items, each link with its explanation
>         Note over C,D: persists link and explanation in a note, or an entry in a navigation note
>         Note over C,D: The note stays as accepted as before and the explanation is not a style example
>         D-->>C: write done
>         C->>S: requests new fingerprints of the written files
>         S->>D: reads the written files
>         S-->>C: new fingerprints
>         C-->>U: reports written, left out and proposed again
>
> — `sad.md §6, «Approve and write», abridged` · full text: [sad.md](../sad.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Accepted notes | An added link is not a new acceptance; the `zettelkasten` acceptance question does not apply to link writes (AC-02c) | Both skills; ADR-0003 |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

> | Aspect | Target | Measurement |
> |---|---|---|
> | Note safety | 0 note files changed without an approved item | Comparison of note files before and after a run |
>
> — `spec.md §6, NFR table, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Outcome | Skill behaviour |
> |---|---|
> | `changed` lists a file | writes no item that writes to or links it, says what changed and proposes it again; writes the other approved items (AC-12) |
> A failure of `facts`, `fingerprint` or `changed` other than the rows above stops the run: the skill
> reports it and writes nothing.
>
> — `contracts/cli.md §What the skill does with the outcome, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-02 — happy path

> **Given** the agent has proposed several connections
> **When** the Owner approves some of them
> **Then** only the approved ones are recorded, each link with its explanation, and the agent reports what was written and what was left out; the proposal is one numbered list, so the Owner can approve any of its items or all of them
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-02b — happy path

> **Given** the agent has proposed a connection
> **When** the Owner approves it with a different wording
> **Then** the agent shows the changed item and writes it only after the Owner approves it
>
> — `spec.md §5, AC-02b, verbatim` · full text: [spec.md](../spec.md)

### AC-02c — domain invariant: a link is not a new acceptance

> **Given** the Owner had accepted the wording of a note
> **When** an approved connection adds a link to it
> **Then** the note stays as accepted as before, the added explanation is not recorded as an example of the Owner's style and the Owner is not asked to accept the note again
>
> — `spec.md §5, AC-02c, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — authorization

> **Given** the Owner has not approved a proposed change, however the request for connections was worded
> **When** the agent continues
> **Then** no note or navigation note is changed
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** after the proposal, the Owner made any change to the text or name of a note or navigation note that a proposed item writes to or links, or deleted it
> **When** the Owner approves that item
> **Then** nothing is written for it, the agent says what changed and proposes it again, and the other approved items are written
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Write approval by item number or all, and the re-shown item for a new wording — `skills/link/SKILL.md`
- [ ] Write the single `changed` check, the writes, the new fingerprints and the report of written, left out and proposed again — `skills/link/SKILL.md`
- [ ] Pin every rule — `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| No item is approved | says nothing was changed |
| A linked or written file changed, moved or disappeared | that item is withheld and proposed again; others are written |
| A script fails during the check | nothing is written |

## Definition of Done

- [ ] `tests/skill-references.test.mjs` passes for approval and writing
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
