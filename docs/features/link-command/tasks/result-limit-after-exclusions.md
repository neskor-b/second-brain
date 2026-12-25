---
id: T6
title: "Apply the result limit after exclusions"
layer: "domain"
deps: []
blocks: ["T7"]
acs: ["AC-05"]
files_hint: ["scripts/lib/search.mjs", "tests/search.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T6 — Apply the result limit after exclusions

## Place in the sequence

- **Blocked by:** none · **Blocks:** T7 — Add qmd.mjs related for a note searched whole · **Wave:** 1.
- **Lane:** own lane.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It keeps excluded notes from taking the places of candidates.

## Inlined context

> **Chosen:** Option 1. It costs no extra model run. When fewer than five eligible candidates remain although the vault holds more, the command reports the shortfall and the agent says so.
>
> — `adr/0002-exclude-linked-notes-after-a-full-depth-query.md §Decision outcome, verbatim` · full text: [ADR](../adr/0002-exclude-linked-notes-after-a-full-depth-query.md)

> 3. **The existing search, filtered afterwards.** The query asks for everything it can reach, then drops the named note, linked notes and navigation notes, and reports a shortfall. → [ADR-0002](adr/0002-exclude-linked-notes-after-a-full-depth-query.md)
>
> — `sad.md §4, strategy 3, verbatim` · full text: [sad.md](../sad.md)

> | Aspect | Target | Measurement |
> |---|---|---|
> | Candidates given to the agent to read | ≥ 5 eligible notes from each search by meaning, one search per part of a long note, when that many are within the search's reach (about its 20 nearest notes); otherwise the shortfall is reported; navigation notes and already linked notes are not eligible | Automated test on a linked fixture vault |
>
> — `spec.md §6, NFR table, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-05 — domain invariant: no repeated connection

> **Given** some notes are already linked with the named note, by any link anywhere in either note, in either direction, with or without an explanation
> **When** the agent looks for new connections
> **Then** neither the named note itself nor any of those notes is proposed as a connection, including the unrecorded side of a pair linked one way, and they do not take the places of other candidates within the search's reach; when fewer than five other notes are within reach although the vault holds more, the agent says so; this does not stop an addition to a navigation note that does not list the named note
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Let `shapeResults` take excluded paths, applied before the limit, and report how many eligible rows there were — `scripts/lib/search.mjs`
- [ ] Keep the existing `search` behaviour and its tests unchanged — `tests/search.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Every row is excluded | empty result, eligible count 0 |
| A leftover trial sample among the rows | still left out |

## Definition of Done

- [ ] `tests/search.test.mjs` passes, old cases untouched
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
