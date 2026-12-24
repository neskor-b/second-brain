---
id: T3
title: "Add the notes.mjs facts command"
layer: "ports"
deps: ["T2"]
blocks: ["T4", "T7"]
acs: ["AC-04", "AC-05", "AC-10", "AC-10b", "AC-10d"]
files_hint: ["scripts/notes.mjs", "tests/notes-cli.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T3 — Add the notes.mjs facts command

## Place in the sequence

- **Blocked by:** T2 — Find links in both directions and list navigation notes · **Blocks:** T4 — Add the fingerprint and changed commands, T7 — Add qmd.mjs related for a note searched whole · **Wave:** 3.
- **Lane:** shares files with T4 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It is the first call of the skill, and it also serves word search when related-note search cannot run.

## Inlined context

> **Chosen:** Option 1. Link direction, exclusion and splitting become code that tests can check, instead of instructions the agent may skip.
>
> — `adr/0001-compute-note-facts-and-candidates-in-scripts.md §Decision outcome, abridged` · full text: [ADR](../adr/0001-compute-note-facts-and-candidates-in-scripts.md)

>     U->>C: asks for connections of a note
>     C->>S: requests facts for the name
>     S->>D: checks the vault marker and reads note names and aliases
>     D-->>S: marker and matching notes
>     alt not a vault set up by the plugin
>         S-->>C: reports that this is not a vault
>         C-->>U: offers vault setup and runs no search
>     else name matches no note or more than one
>         S-->>C: reports no match or all matches
>         C-->>U: says so and asks which note is meant
>     else named note is a navigation note
>         S-->>C: reports a navigation note
>         C-->>U: says navigation notes are not connected by this command
>     else one other note matches
>         S-->>C: note, sections, linked notes and navigation notes
>         C->>S: requests candidates, naming the headings to skip
>         S->>D: reads the named note
>         D-->>S: note text
>         alt no thought text is left
>             S-->>C: reports nothing to search
>             C-->>U: says there is nothing to search
>         else thought text is present
>             S-->>C: continues with the candidate search
>         end
>     end
>
> — `sad.md §6, «Refuse before searching», abridged` · full text: [sad.md](../sad.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Error handling | One stderr line with a dotted code, non-zero exit; `related` prints no result after any failure | `scripts/lib/cli.mjs`; semantic-search ADR-0002 |
> | Input | The note name arrives on standard input, never interpreted by the shell | semantic-search ADR-0001 |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> Finds the named note and returns what the skill needs before searching. It does not need search: a
> marker in any state is accepted, and differing search settings or a linked top-level folder do not
> stop it (ADR-0001, SAD §8). This is also how the agreed word search knows what to leave out.
>
> ```sh
> node ../../scripts/notes.mjs facts "/Users/<user>/vault" <<'SECOND_BRAIN_NAME'
> Example thought
> SECOND_BRAIN_NAME
> ```
>
> Input: one non-blank line. A line equal to a note's path selects that note. Otherwise it is compared
> with file names, without `.md`, and with `aliases`.
> | `match` | Meaning | Other fields |
> |---|---|---|
> | `one` | one note that is not a navigation note | `note`, `linked`, `navigationNotes`, `unread` |
> | `none` | no note matches | `unread` |
> | `many` | more than one note matches | `matches`, `unread` |
> | `navigation` | the one match is a navigation note | `matches`, `unread` |
>
> All four are results (exit `0`).
>
> — `contracts/cli.md §notes.mjs facts, abridged` · full text: [cli.md](../contracts/cli.md)

> The named note itself must be readable.
>
> | Error code | When | Exit |
> |---|---|---|
> | `cli.usage` | wrong arguments | 2 |
> | `notes.bad_input` | input is blank or more than one line | 2 |
> | `vault.bad_path` | the path is refused | 1 |
> | `vault.not_vault` | no usable vault marker; the skill offers vault setup and runs no search (AC-10d) | 1 |
> | `notes.unreadable` | the named note cannot be read | 1 |
>
> — `contracts/cli.md §notes.mjs facts, errors, verbatim` · full text: [cli.md](../contracts/cli.md)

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

### AC-10 — error

> **Given** the name the Owner gave matches no note, or more than one, by file name or alias regardless of letter case
> **When** the Owner asks for connections
> **Then** the agent says so, asks which note is meant and changes nothing
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-10b — error

> **Given** the named note is a navigation note
> **When** the Owner asks for its connections
> **Then** the agent says this command does not connect navigation notes and changes nothing, while any other note, including a draft or a source record, can be named
>
> — `spec.md §5, AC-10b, verbatim` · full text: [spec.md](../spec.md)

### AC-10d — cross-context

> **Given** the folder is not a vault that the plugin set up
> **When** the Owner asks for connections
> **Then** the agent offers vault setup, runs no search of any kind and changes nothing
>
> — `spec.md §5, AC-10d, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add the `facts` command: read one line from stdin, check the marker (any state) and print the contract's JSON — `scripts/notes.mjs`
- [ ] Raise the contract's error codes through `CliError` — `scripts/notes.mjs`
- [ ] Test each match value, each error and the unchanged vault — `tests/notes-cli.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Blank or two-line input | `notes.bad_input`, exit 2 |
| Folder without a usable marker | `vault.not_vault`, exit 1 |
| Linked top-level folder or differing search settings | `facts` still succeeds and follows no link |

## Definition of Done

- [ ] `tests/notes-cli.test.mjs` passes for `facts`
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
