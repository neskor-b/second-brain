---
id: T2
title: "Find links in both directions and list navigation notes"
layer: "domain"
deps: ["T1"]
blocks: ["T3", "T5"]
acs: ["AC-04", "AC-05"]
files_hint: ["scripts/lib/notes.mjs", "tests/notes.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Find links in both directions and list navigation notes

## Place in the sequence

- **Blocked by:** T1 — Read vault notes and match a name by path, file name or alias · **Blocks:** T3 — Add the notes.mjs facts command, T5 — Cut a note to its title and thought and split a long text · **Wave:** 2.
- **Lane:** shares files with T1, T4, T5 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It makes already linked notes known, so they are never proposed again.

## Inlined context

> - **Links** are wikilinks, embeds and Markdown links anywhere in a note, properties included. A name
>   that fits several notes counts as a link to each of them.
> - A **navigation note** is a note under `maps/` or with `type: navigation`.
>
> — `contracts/cli.md §Common rules, links, abridged` · full text: [cli.md](../contracts/cli.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Links | Wikilinks, embeds and Markdown links anywhere in a note, both directions; an ambiguous name counts as linked with every match | Here |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

> | Risk / debt | Severity | Mitigation | Owner |
> |---|---|---|---|
> | Own link parsing differs from the note application on unusual forms, so a linked note is proposed again | Medium | Fixture vault with every supported form; approval still guards the write | neskor |
>
> — `sad.md §11, risk table, abridged` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1. Link direction, exclusion and splitting become code that tests can check, instead of instructions the agent may skip.
>
> — `adr/0001-compute-note-facts-and-candidates-in-scripts.md §Decision outcome, abridged` · full text: [ADR](../adr/0001-compute-note-facts-and-candidates-in-scripts.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Field | Type | Values |
> |---|---|---|
> | `linked[]` | paths | notes linked with the named note in either direction, navigation notes left out; never the named note |
> | `navigationNotes[]` | `{ path, listsNote }` | every navigation note of the vault; `listsNote` is `true` when it links the named note |
> | `matches[]` | paths | every matching note |
> | `unread[]` | paths | notes and folders that could not be read; their names, aliases and links were not checked, and the skill says so |
>
> — `contracts/cli.md §notes.mjs facts, fields, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-04 — happy path

> **Given** the framing question of an existing navigation note covers the thought of the named note, and that navigation note does not list it
> **When** the agent presents the proposal, having read every navigation note of the vault
> **Then** adding it there is a separate item, no new navigation note is proposed, and navigation notes take none of the candidates' places
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — domain invariant: no repeated connection

> **Given** some notes are already linked with the named note, by any link anywhere in either note, in either direction, with or without an explanation
> **When** the agent looks for new connections
> **Then** neither the named note itself nor any of those notes is proposed as a connection, including the unrecorded side of a pair linked one way, and they do not take the places of other candidates within the search's reach; when fewer than five other notes are within reach although the vault holds more, the agent says so; this does not stop an addition to a navigation note that does not list the named note
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Extract wikilinks, embeds and Markdown links from the whole note, properties included — `scripts/lib/notes.mjs`
- [ ] Resolve targets to note paths; an ambiguous name counts for each match — `scripts/lib/notes.mjs`
- [ ] Return `linked` (both directions, navigation notes and the named note left out) and `navigationNotes` with `listsNote` — `scripts/lib/notes.mjs`
- [ ] Cover each link form and direction — `tests/notes.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| A one-way link from another note to the named note | that note is in `linked` |
| A link with a heading, block or display text, or a percent-encoded Markdown target | resolves to the note |
| Another note cannot be read | it is listed in `unread`, the rest is returned |

## Definition of Done

- [ ] `tests/notes.test.mjs` passes for links and navigation notes
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
