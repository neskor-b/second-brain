---
id: T6
title: "Report orphan notes and the healthy verdict"
layer: "app"
deps: ["T5"]
blocks: ["T7"]
acs: ["AC-04", "AC-05", "AC-09", "AC-06"]
files_hint: ["scripts/health.mjs", "tests/health.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T6 — Report orphan notes and the healthy verdict

## Place in the sequence

- **Blocked by:** T5 — Report broken and ambiguous links · **Blocks:** T7 — Split a long report into pages · **Wave:** 5.
- **Lane:** shares `scripts/health.mjs` with T4, T5, T7; `tests/health.test.mjs` with T4, T5, T7, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** a list of notes connected to nothing
> **So that** lost thoughts do not stay invisible
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task finds the notes connected to nothing and states when the vault is healthy.

## Inlined context

> | Connections | Only a link from one note to another existing note counts. Self-links, broken and ambiguous links and links to attachments or `_system/` do not | here |
>
> — `sad.md §8, «Connections» row, verbatim` · full text: [sad.md](../sad.md)

> ```
> alt no link to another existing note in either direction
> S->>S: record as orphan and mark whether it is a draft
> else at least one such link
> ```
>
> — `sad.md §6, flow 3, note loop, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | `complete` | boolean | `false` when anything in the checked part was not read (AC-06) |
> | `healthy` | boolean | `true` only when `complete` and there is no broken link, ambiguous link or orphan note (AC-09) |
>
> — `contracts/cli.md §Summary fields, `complete` and `healthy`, verbatim` · full text: [cli.md](../contracts/cli.md)

> | `orphans[].note` | string | a note with no link to or from another existing note (AC-04, AC-05) |
> | `orphans[].draft` | boolean | the note's `status` property is `draft` (AC-04) |
>
> — `contracts/cli.md §Findings, orphan rows, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-04 — happy path

> **Given** a thought note, map or source record links to no other note and no other note links to it
> **When** the Owner asks for a health check
> **Then** the report lists it as an orphan note and says whether it is a draft
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — domain invariant, what counts as a connection

> **Given** one note has only outgoing links to existing notes, and another has only a link to itself, a broken link and an ambiguous link
> **When** the Owner asks for a health check
> **Then** the first note is not listed as an orphan note and the second one is
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — happy path, healthy vault

> **Given** every note was read and nothing is broken, ambiguous or orphaned
> **When** the Owner asks for a health check
> **Then** the report says so and states how many notes were checked
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — error, partial reading

> **Given** a file inside the checked part of the vault cannot be read, or a folder there is a symbolic link and is not entered
> **When** the Owner asks for a health check
> **Then** the report names what was not checked, says the result is incomplete, and does not call the vault healthy; the system folder and hidden folders are never checked and do not make a result incomplete
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `scripts/health.mjs` count only note-to-other-note links as connections
- [ ] Fill `orphans` with the `draft` flag, `counts.orphans` and `healthy`
- [ ] Extend `tests/health.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Only a self-link, a broken link and an ambiguous link | Orphan |
| Only outgoing links to existing notes | Not an orphan |
| Only a link to an attachment | Orphan |
| Nothing found but something not read | `healthy` is `false` |

## Definition of Done

- [ ] `tests/health.test.mjs` passes for orphan, draft, connection and healthy or incomplete cases.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
