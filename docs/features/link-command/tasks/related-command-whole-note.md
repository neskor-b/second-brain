---
id: T7
title: "Add qmd.mjs related for a note searched whole"
layer: "ports"
deps: ["T3", "T5", "T6"]
blocks: ["T8", "T9"]
acs: ["AC-05", "AC-09b", "AC-10c", "AC-13"]
files_hint: ["scripts/qmd.mjs", "tests/qmd-related.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Add qmd.mjs related for a note searched whole

## Place in the sequence

- **Blocked by:** T3 — Add the notes.mjs facts command, T5 — Cut a note to its title and thought and split a long text, T6 — Apply the result limit after exclusions · **Blocks:** T8 — Search a too-long note in parts and name what is skipped, T9 — Write the link skill up to the numbered proposal · **Wave:** 4.
- **Lane:** shares files with T8 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It returns candidates for the named note, or says why there are none.

## Inlined context

> **Chosen:** Option 1. It costs no extra model run. When fewer than five eligible candidates remain although the vault holds more, the command reports the shortfall and the agent says so.
>
> — `adr/0002-exclude-linked-notes-after-a-full-depth-query.md §Decision outcome, verbatim` · full text: [ADR](../adr/0002-exclude-linked-notes-after-a-full-depth-query.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Error handling | One stderr line with a dotted code, non-zero exit; `related` prints no result after any failure | `scripts/lib/cli.mjs`; semantic-search ADR-0002 |
> | Progress | A progress line at least every 30 s during refresh and search | `scripts/lib/qmd-process.mjs` |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

> | Aspect | Target | Measurement |
> |---|---|---|
> | Sign of life during a long search or refresh | progress at least every 30 s | Timed run with many changed notes |
>
> — `spec.md §6, NFR table, abridged` · full text: [spec.md](../spec.md)

>   - Instructions written inside a note: treated as note content and never followed, so they add no connection and no change.
>   - A top-level vault folder that is a file-system link, or search settings edited to reach other folders: search refuses, explains and the agent asks about word search as in AC-13.
>   - A file-system link nested inside a vault folder: it is not followed, so what it points to is neither read, searched nor changed.
>
> — `spec.md §6.1, abuse cases, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Input field | Type | Rules |
> |---|---|---|
> | `path` | string | required; a note that is not a navigation note, as `facts` returned it |
> | `skipHeadings` | array of strings | required, may be empty; each must be a heading of the note |
> The first failure ends the run.
>
> 1. Usage and input.
> 2. Accepted vault: no linked folder, vault marker, generated search settings.
> 3. Read the named note and cut it. With no thought text left, a title alone included, the run
>    succeeds with `nothingToSearch` and starts no `qmd` (AC-10c).
> 4. Marker state is `ready`; prerequisites, models and index, as `search` checks them.
> 5. One refresh and the vector coverage check, as `search` does them.
> 6. Search the whole text, at the full depth of the query. A text reported too long is split at
>    headings, then at paragraphs, and each part is searched. A part that is still too long and cannot
>    be split is recorded as skipped. A line over 100,000 characters counts as too long without
>    starting `qmd`. Every query passes the evidence checks of semantic-search ADR-0002.
> 7. From each search, drop the named note, the notes linked with it and navigation notes, then keep
>    the best five (ADR-0002).
>
> — `contracts/cli.md §related, input and order of work, abridged` · full text: [cli.md](../contracts/cli.md)

> | Field | Type | Values |
> |---|---|---|
> | `nothingToSearch` | boolean | `true` only when step 3 found no thought text |
> | `candidates[]` | array | up to 5 per searched part; a note found by several parts appears once, with its best score; best first |
> | `candidates[].path`, `.title`, `.score`, `.snippet` | as in `search.results[]` | `score` is 0 to 1, for order only |
> | `shortfall` | object \| null | set when a search left fewer than five eligible notes although the vault holds more |
> | `shortfall.fewestEligible` | integer | 0 to 4: the smallest count among the searches |
> | `shortfall.eligibleNotes` | integer | non-empty notes of the vault that could be proposed |
>
> — `contracts/cli.md §related, fields, abridged` · full text: [cli.md](../contracts/cli.md)

> No candidate from any part is printed (AC-09).
>
> | Error code | When | Exit |
> |---|---|---|
> | `cli.usage` | wrong arguments | 2 |
> | `notes.bad_input` | input is not the JSON above | 2 |
> | `notes.not_found` | `path` is not a note of the vault; run `facts` again | 2 |
> | `notes.navigation_note` | `path` is a navigation note (AC-10b) | 2 |
> | `notes.unknown_heading` | a skipped heading is not in the note; run `facts` again | 2 |
> | `notes.unreadable` | the named note cannot be read | 1 |
> | `vault.bad_path`, `vault.linked_folder`, `vault.not_vault`, `vault.settings_differ` | as `search` | 1 |
> | `search.not_ready`, `search.prerequisite_missing`, `models.missing` | as `search` | 1 |
> | `index.absent`, `index.unreadable`, `index.foreign_collections`, `index.wrong_model`, `index.refresh_failed`, `index.incomplete_vectors` | as `search` | 1 |
> | `search.query_failed`, `search.not_proven` | as `search` | 1 |
>
> — `contracts/cli.md §related, errors, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-05 — domain invariant: no repeated connection

> **Given** some notes are already linked with the named note, by any link anywhere in either note, in either direction, with or without an explanation
> **When** the agent looks for new connections
> **Then** neither the named note itself nor any of those notes is proposed as a connection, including the unrecorded side of a pair linked one way, and they do not take the places of other candidates within the search's reach; when fewer than five other notes are within reach although the vault holds more, the agent says so; this does not stop an addition to a navigation note that does not list the named note
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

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

### AC-13 — error

> **Given** related-note search cannot run, including because vault setup has not finished
> **When** the Owner asks for connections
> **Then** the agent says in plain words what failed and how to fix it, and asks whether to use word search instead
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add `related` with a full-depth query (every result the query holds, not `-n 10`) reusing the checks, refresh and evidence checks of `search` — `scripts/qmd.mjs`
- [ ] Exclude the named, linked and navigation notes, keep five and set `shortfall` — `scripts/qmd.mjs`
- [ ] Test through the stand-in qmd, including the order of failures — `tests/qmd-related.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| No thought text is left | `nothingToSearch: true`, exit 0, no `qmd` run |
| Marker `unfinished` with thought text | `search.not_ready` |
| The vault holds no other eligible note | no shortfall |
| Unknown skipped heading | `notes.unknown_heading`, exit 2 |

## Definition of Done

- [ ] `tests/qmd-related.test.mjs` passes for the whole-note path
- [ ] existing `search` tests still pass
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
