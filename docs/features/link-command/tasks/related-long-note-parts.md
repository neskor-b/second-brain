---
id: T8
title: "Search a too-long note in parts and name what is skipped"
layer: "ports"
deps: ["T7"]
blocks: ["T12"]
acs: ["AC-05", "AC-09"]
files_hint: ["scripts/qmd.mjs", "tests/qmd-related.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Search a too-long note in parts and name what is skipped

## Place in the sequence

- **Blocked by:** T7 — Add qmd.mjs related for a note searched whole · **Blocks:** T12 — Test candidates on a linked fixture vault and time the search · **Wave:** 5.
- **Lane:** shares files with T7 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to know what was checked when no connection is proposed
> **So that** I do not mistake an incomplete check for an empty result
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It makes a long note fully covered, or says which part was not.

## Inlined context

>     loop each part, starting with the whole note
>         S->>X: searches by meaning at full depth
>         alt results returned
>             X-->>S: nearest notes
>         else part too long and can be split
>             X-->>S: too long
>             S->>S: splits at headings, then paragraphs, and queues the parts
>         else part too long and cannot be split
>             X-->>S: too long
>             S->>S: records the skipped part
>         end
>     end
>     alt any other search or refresh failure
>         S-->>C: reports the failure and no result from any part
>
> — `sad.md §6, «Search for candidates», abridged` · full text: [sad.md](../sad.md)

> | Risk / debt | Severity | Mitigation | Owner |
> |---|---|---|---|
> | A note of up to 4,000 characters that QMD finds too long is split, and the extra model runs can break the 20 s target | Medium | Time such a note before release; split earlier if needed | neskor |
>
> — `sad.md §11, risk table, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> 6. Search the whole text, at the full depth of the query. A text reported too long is split at
>    headings, then at paragraphs, and each part is searched. A part that is still too long and cannot
>    be split is recorded as skipped. A line over 100,000 characters counts as too long without
>    starting `qmd`. Every query passes the evidence checks of semantic-search ADR-0002.
>
> — `contracts/cli.md §related, step 6, abridged` · full text: [cli.md](../contracts/cli.md)

> | Field | Type | Values |
> |---|---|---|
> | `candidates[]` | array | up to 5 per searched part; a note found by several parts appears once, with its best score; best first |
> | `candidates[].path`, `.title`, `.score`, `.snippet` | as in `search.results[]` | `score` is 0 to 1, for order only |
> | `searchedParts` | integer | searches by meaning that ran; `1` for a note searched whole |
> | `skippedParts[]` | `{ heading, excerpt }` | parts too long to search; `heading` is `null` before the first heading; `excerpt` is at most 80 characters |
> | `shortfall` | object \| null | set when a search left fewer than five eligible notes although the vault holds more |
> | `shortfall.fewestEligible` | integer | 0 to 4: the smallest count among the searches |
> There is no score cutoff: a candidate is not yet a connection. With `searchedParts` `0` and
> `nothingToSearch` `false`, no part could be searched, and the skill says so instead of "searched".
>
> — `contracts/cli.md §related, part fields, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-05 — domain invariant: no repeated connection

> **Given** some notes are already linked with the named note, by any link anywhere in either note, in either direction, with or without an explanation
> **When** the agent looks for new connections
> **Then** neither the named note itself nor any of those notes is proposed as a connection, including the unrecorded side of a pair linked one way, and they do not take the places of other candidates within the search's reach; when fewer than five other notes are within reach although the vault holds more, the agent says so; this does not stop an addition to a navigation note that does not list the named note
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — error

> **Given** the named note is too long to be searched in one piece
> **When** the agent searches for candidates
> **Then** it searches the note in complete parts so that the whole note is covered; a part that is too long and cannot be split is named, including when nothing was found, and the proposal is built from the other parts; after any other failure of the search, no result from any part is presented and AC-13 applies
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Queue the parts from the splitter whenever qmd reports a text too long; a line over 100,000 characters counts as too long without a run — `scripts/qmd.mjs`
- [ ] Merge candidates, count searched parts, record skipped parts and the smallest eligible count — `scripts/qmd.mjs`
- [ ] Test splitting, merging, skipping and failure in a later part — `tests/qmd-related.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| A part cannot be split and is too long | listed in `skippedParts`, other parts searched |
| No part could be searched | `searchedParts: 0`, `nothingToSearch: false`, exit 0 |
| A later part fails for another reason | exit 1, no candidate printed |

## Definition of Done

- [ ] `tests/qmd-related.test.mjs` passes for long notes
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
