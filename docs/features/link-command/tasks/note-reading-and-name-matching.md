---
id: T1
title: "Read vault notes and match a name by path, file name or alias"
layer: "domain"
deps: []
blocks: ["T2"]
acs: ["AC-10", "AC-10b"]
files_hint: ["scripts/lib/notes.mjs", "tests/notes.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T1 — Read vault notes and match a name by path, file name or alias

## Place in the sequence

- **Blocked by:** none · **Blocks:** T2 — Find links in both directions and list navigation notes · **Wave:** 1.
- **Lane:** shares files with T2, T4, T5 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to name an existing note and get the connections it could have
> **So that** earlier and later thoughts become linked
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

It lets the named note be found, or reported as missing or ambiguous.

## Inlined context

> scripts/
> ├── notes.mjs                  new: facts about a named note; take and check fingerprints
> ├── qmd.mjs                    extended: `related`
> └── lib/
>     ├── notes.mjs              new: names, aliases, sections, links both ways, fingerprints
>     ├── search.mjs             extended: result limit after exclusions
>
> — `sad.md §5, decomposition, abridged` · full text: [sad.md](../sad.md)

> - **Notes** are the `*.md` files of the vault outside `_system/`, `attachments/` and hidden folders:
>   the set the search index covers. A file-system link is never followed, at any depth. A leftover
>   trial sample of vault setup is never a note.
> - **Names** are compared ignoring letter case and Unicode composition (SAD §8).
> - A **navigation note** is a note under `maps/` or with `type: navigation`.
> - A note's **title** is its first level-1 heading, or else its file name without `.md`.
>
> — `contracts/cli.md §Common rules, abridged` · full text: [cli.md](../contracts/cli.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Vault boundary | Marker required; a linked top-level folder stops search but not the facts, which never follow a link, so word search stays possible; nested file-system links are not followed | `scripts/lib/vault-state.mjs`; spec §6.1 |
> | Names | Compared by file name or alias, ignoring letter case and Unicode composition | §4, here |
>
> — `sad.md §8, crosscutting table, abridged` · full text: [sad.md](../sad.md)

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

> Input: one non-blank line. A line equal to a note's path selects that note. Otherwise it is compared
> with file names, without `.md`, and with `aliases`.
>
> | `match` | Meaning | Other fields |
> |---|---|---|
> | `one` | one note that is not a navigation note | `note`, `linked`, `navigationNotes`, `unread` |
> | `none` | no note matches | `unread` |
> | `many` | more than one note matches | `matches`, `unread` |
> | `navigation` | the one match is a navigation note | `matches`, `unread` |
>
> All four are results (exit `0`).
>
> — `contracts/cli.md §notes.mjs facts, input and match, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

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

## Checklist

- [ ] List the notes of a vault without following any file-system link, collecting unreadable paths — `scripts/lib/notes.mjs`
- [ ] Parse properties (`aliases`, `type`), headings with their level (skipping code blocks) and the title — `scripts/lib/notes.mjs`
- [ ] Match an input line against path, file name and aliases, ignoring case and Unicode composition — `scripts/lib/notes.mjs`
- [ ] Cover every case with temporary vaults — `tests/notes.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Two notes share a file name in different folders | `many`; the full path selects one |
| A leftover trial sample in `notes/` | not a note |
| A nested symbolic link | not listed, not read |

## Definition of Done

- [ ] `tests/notes.test.mjs` passes for enumeration and matching
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
