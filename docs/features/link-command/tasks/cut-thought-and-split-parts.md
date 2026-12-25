---
id: T5
title: "Cut a note to its title and thought and split a long text"
layer: "domain"
deps: ["T2"]
blocks: ["T7"]
acs: ["AC-09", "AC-09b", "AC-10c"]
files_hint: ["scripts/lib/notes.mjs", "tests/notes.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Cut a note to its title and thought and split a long text

## Place in the sequence

- **Blocked by:** T2 — Find links in both directions and list navigation notes · **Blocks:** T7 — Add qmd.mjs related for a note searched whole · **Wave:** 3.
- **Lane:** shares files with T1, T2, T4 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It prepares the exact text that search receives.

## Inlined context

> The agent picks the connections and sources headings from `facts`, because they are in the Owner's
> language. Properties are always cut. A skipped heading cuts its section up to the next heading of the
> same or a higher level. What is left is the title and the thought (AC-09b).
>
> — `contracts/cli.md §related, cutting, verbatim` · full text: [cli.md](../contracts/cli.md)

> - **Long notes:** the text is searched whole. Only when QMD reports it too long is it split at headings, then paragraphs. A paragraph that still does not fit is listed as skipped.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Empty note | When no thought text is left after cutting, `related` succeeds and says there is nothing to search; it is not an error and leads to no word search | Here; spec AC-10c |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

> | Field | Type | Values |
> |---|---|---|
> | `skippedParts[]` | `{ heading, excerpt }` | parts too long to search; `heading` is `null` before the first heading; `excerpt` is at most 80 characters |
>
> — `contracts/cli.md §related, skipped parts, abridged` · full text: [cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-09 — error

> **Given** the named note is too long to be searched in one piece
> **When** the agent searches for candidates
> **Then** it searches the note in complete parts so that the whole note is covered; a part that is too long and cannot be split is named, including when nothing was found, and the proposal is built from the other parts; after any other failure of the search, no result from any part is presented and AC-13 applies
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-09b — happy path

> **Given** the named note has a title, a thought, service fields, a connections section and sources
> **When** the agent searches for candidates
> **Then** it searches with the title and the thought only
>
> — `spec.md §5, AC-09b, verbatim` · full text: [spec.md](../spec.md)

### AC-10c — error

> **Given** the named note has no thought to search, only empty text or service information
> **When** the Owner asks for its connections
> **Then** the agent says there is nothing to search and changes nothing
>
> — `spec.md §5, AC-10c, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Cut properties and the sections of the skipped headings; a title alone counts as no thought — `scripts/lib/notes.mjs`
- [ ] Split a text one level at a time: headings, then paragraphs; put the title in front of every part (contract sync report OQ-2 default) — `scripts/lib/notes.mjs`
- [ ] Test that the parts together hold the whole thought — `tests/notes.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Only properties, connections and sources remain | no thought text |
| One paragraph, no headings | cannot be split further |
| A heading-like line inside a code block | neither cuts nor splits |

## Definition of Done

- [ ] `tests/notes.test.mjs` passes for cutting and splitting
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
