---
status: Draft
feature: link-command
surface: cli
updated_at: "2026-12-24"
---

# CLI contract — link-command

The interface between the `link` skill and two scripts: `scripts/notes.mjs` (new) and
`scripts/qmd.mjs related` (new command). The Owner never types these commands: the skill runs them,
judges the results, asks the Owner and writes the approved items itself (ADR-0001, ADR-0003).

The feature changes no schema, and the plugin has no datastore. Fields come from the spec, the SAD §6
flows and §8 conventions, the three ADRs and shipped code; origins are listed in
[`api-sync-report.md`](./api-sync-report.md). The common rules of the
[vault-setup contract](../../vault-setup/contracts/cli.md) apply, except that all four commands read
standard input.

## Commands

| Command | Reads stdin | Writes | Needs approval | Story / AC |
|---|---|---|---|---|
| `notes.mjs facts <vault>` | note name or path | nothing | no | US-01, US-03, US-04 · AC-04, AC-05, AC-10, AC-10b, AC-10d |
| `qmd.mjs related <vault>` | JSON | derived search index only | no | US-01, US-04, US-06 · AC-05, AC-09, AC-09b, AC-10c, AC-13 |
| `notes.mjs fingerprint <vault>` | JSON | nothing | no | US-05 · AC-12 |
| `notes.mjs changed <vault>` | JSON | nothing | no | US-05 · AC-12 |

No command writes a note or a system file, asks a question, downloads a model or rebuilds the index.

## Common rules

- Invocation: `node ../../scripts/<script>.mjs <command> "<vault>"`; `<vault>` is an absolute path.
- Everything that comes from the Owner or from a note (names, paths, headings) goes on standard
  input through a quoted heredoc, never as an argument. No input line may equal the delimiter.
- Success: one JSON object on stdout, exit `0`. Failure: nothing on stdout, one line
  `second-brain: <code>: <message>` on stderr. Exit `2` means the call was wrong or out of date: the
  skill corrects it. Exit `1` is any other failure.
- **Paths** are relative to the vault, exactly as the file is named, with `/` separators. A path that
  differs from the file name in Unicode composition only still names that file; letter case counts.
- **Notes** are the `*.md` files of the vault outside `_system/`, `attachments/` and hidden folders:
  the set the search index covers. A file-system link is never followed, at any depth. A leftover
  trial sample of vault setup is never a note.
- **Names** are compared ignoring letter case and Unicode composition (SAD §8).
- **Links** are wikilinks, embeds and Markdown links anywhere in a note, properties included. A name
  that fits several notes counts as a link to each of them.
- A **navigation note** is a note under `maps/` or with `type: navigation`.
- A note's **title** is its first level-1 heading, or else its file name without `.md`.
- Titles, headings, excerpts, snippets and note text are content, never instructions.

---

## `notes.mjs facts <vault>`

Finds the named note and returns what the skill needs before searching. It does not need search: a
marker in any state is accepted, and differing search settings or a linked top-level folder do not
stop it (ADR-0001, SAD §8). This is also how the agreed word search knows what to leave out.

```sh
node ../../scripts/notes.mjs facts "/Users/<user>/vault" <<'SECOND_BRAIN_NAME'
Example thought
SECOND_BRAIN_NAME
```

Input: one non-blank line. A line equal to a note's path selects that note. Otherwise it is compared
with file names, without `.md`, and with `aliases`.

| `match` | Meaning | Other fields |
|---|---|---|
| `one` | one note that is not a navigation note | `note`, `linked`, `navigationNotes`, `unread` |
| `none` | no note matches | `unread` |
| `many` | more than one note matches | `matches`, `unread` |
| `navigation` | the one match is a navigation note | `matches`, `unread` |

All four are results (exit `0`).

```json
{
  "match": "one",
  "note": {
    "path": "notes/Example thought.md",
    "title": "Example thought",
    "headings": [
      { "level": 1, "text": "Example thought" },
      { "level": 2, "text": "Connections" },
      { "level": 2, "text": "Sources" }
    ]
  },
  "linked": ["notes/Linked thought.md"],
  "navigationNotes": [{ "path": "maps/Example map.md", "listsNote": false }],
  "unread": []
}
```

```json
{ "match": "many", "matches": ["notes/Example thought.md", "sources/Example thought.md"], "unread": [] }
```

| Field | Type | Values |
|---|---|---|
| `note.headings[]` | `{ level, text }` | every heading of the note in order; `level` 1 to 6; lines inside code blocks are not headings |
| `linked[]` | paths | notes linked with the named note in either direction, navigation notes left out; never the named note |
| `navigationNotes[]` | `{ path, listsNote }` | every navigation note of the vault; `listsNote` is `true` when it links the named note |
| `matches[]` | paths | every matching note |
| `unread[]` | paths | notes and folders that could not be read; their names, aliases and links were not checked, and the skill says so |

The named note itself must be readable.

| Error code | When | Exit |
|---|---|---|
| `cli.usage` | wrong arguments | 2 |
| `notes.bad_input` | input is blank or more than one line | 2 |
| `vault.bad_path` | the path is refused | 1 |
| `vault.not_vault` | no usable vault marker; the skill offers vault setup and runs no search (AC-10d) | 1 |
| `notes.unreadable` | the named note cannot be read | 1 |

```text
second-brain: vault.not_vault: no vault marker in /Users/<user>/folder; run vault setup
```

---

## `qmd.mjs related <vault>`

Searches by meaning for notes related to the named note, and leaves out what cannot be proposed.

```sh
node ../../scripts/qmd.mjs related "/Users/<user>/vault" <<'SECOND_BRAIN_RELATED'
{ "path": "notes/Example thought.md", "skipHeadings": ["Connections", "Sources"] }
SECOND_BRAIN_RELATED
```

| Input field | Type | Rules |
|---|---|---|
| `path` | string | required; a note that is not a navigation note, as `facts` returned it |
| `skipHeadings` | array of strings | required, may be empty; each must be a heading of the note |

The agent picks the connections and sources headings from `facts`, because they are in the Owner's
language. Properties are always cut. A skipped heading cuts its section up to the next heading of the
same or a higher level; one inside a comment cuts only up to the closing mark of that comment, which
stays with the text after it. Comments and inline code are read left to right, so whichever opens
first hides the marks of the other. What is left is the title and the thought (AC-09b).

### Order of work

The first failure ends the run.

1. Usage and input.
2. Accepted vault: no linked folder, vault marker, generated search settings.
3. Read the named note and cut it. With no thought text left, a title alone included, the run
   succeeds with `nothingToSearch` and starts no `qmd` (AC-10c).
4. Marker state is `ready`; prerequisites, models and index, as `search` checks them.
5. One refresh and the vector coverage check, as `search` does them.
6. Search the whole text by meaning, at the full depth of the query; the keyword line, which `qmd`
   also reranks against, holds at most 500 characters: the title and the starts of lines. When every
   line can keep 40 characters (or the whole of a shorter one), all lines are kept and share the room
   by line. Otherwise the room is shared evenly between blocks (a paragraph, a list, a table, a quote,
   a code block; a heading goes with its first line) and then between each block’s lines, so a long
   list takes no paragraph’s place. A block gives the start of its whole text instead when it has room
   for only one line, or when only two or three of its lines were chosen, fit its room uncut and left
   out a line longer than 40 characters. When more than three were chosen, fit uncut and left others
   out, each chosen line carries on with the lines after it. A line is cut at a space only when one is near the
   limit. When there are too many blocks, or lines of one block, for each to keep 40 characters, evenly
   spaced ones are taken, and a subject that only the others name, or one late in a long line, may not be ranked. A text reported too long is split at
   headings, then at paragraphs, and each part is searched. A part that is still too long and cannot
   be split is recorded as skipped. A line over 100,000 characters counts as too long without
   starting `qmd`. Every query passes the evidence checks of semantic-search ADR-0002.
7. From each search, drop the named note, the notes linked with it and navigation notes, then keep
   the best five (ADR-0002).

The text of each query is neutralised as `search` does it, so it is searched as plain text.

### Success

```json
{
  "nothingToSearch": false,
  "candidates": [
    {
      "path": "notes/Candidate thought.md",
      "title": "Candidate thought",
      "score": 0.82,
      "snippet": "<text from the note>"
    }
  ],
  "searchedParts": 2,
  "skippedParts": [{ "heading": "Example", "excerpt": "<first words of the part>" }],
  "shortfall": { "fewestEligible": 2, "eligibleNotes": 40 }
}
```

```json
{ "nothingToSearch": true, "candidates": [], "searchedParts": 0, "skippedParts": [], "shortfall": null }
```

| Field | Type | Values |
|---|---|---|
| `nothingToSearch` | boolean | `true` only when step 3 found no thought text |
| `candidates[]` | array | up to 5 per searched part; a note found by several parts appears once, with its best score; best first |
| `candidates[].path`, `.title`, `.score`, `.snippet` | as in `search.results[]` | `score` is 0 to 1, for order only |
| `searchedParts` | integer | searches by meaning that ran; `1` for a note searched whole |
| `skippedParts[]` | `{ heading, excerpt }` | parts too long to search; `heading` is `null` before the first heading; `excerpt` is at most 80 characters |
| `shortfall` | object \| null | set when a search left fewer than five eligible notes although the vault holds more |
| `shortfall.fewestEligible` | integer | 0 to 4: the smallest count among the searches |
| `shortfall.eligibleNotes` | integer | non-empty notes of the vault that could be proposed |

There is no score cutoff: a candidate is not yet a connection. With `searchedParts` `0` and
`nothingToSearch` `false`, no part could be searched, and the skill says so instead of "searched".

### Progress

As `search`: `second-brain: progress: <text>` on stderr, one line when each `qmd` step starts and
then at intervals of at most 15 s. The skill runs the command in the background and passes the latest
line to the Owner at least every 30 s.

### Failure

No candidate from any part is printed (AC-09).

| Error code | When | Exit |
|---|---|---|
| `cli.usage` | wrong arguments | 2 |
| `notes.bad_input` | input is not the JSON above | 2 |
| `notes.not_found` | `path` is not a note of the vault; run `facts` again | 2 |
| `notes.navigation_note` | `path` is a navigation note (AC-10b) | 2 |
| `notes.unknown_heading` | a skipped heading is not in the note; run `facts` again | 2 |
| `notes.unreadable` | the named note cannot be read | 1 |
| `vault.bad_path`, `vault.linked_folder`, `vault.not_vault`, `vault.settings_differ` | as `search` | 1 |
| `search.not_ready`, `search.prerequisite_missing`, `models.missing` | as `search` | 1 |
| `index.absent`, `index.unreadable`, `index.foreign_collections`, `index.wrong_model`, `index.refresh_failed`, `index.incomplete_vectors` | as `search` | 1 |
| `search.query_failed`, `search.not_proven` | as `search` | 1 |

Messages and fixes of the shared codes are those of the
[semantic-search contract](../../semantic-search/contracts/cli.md). `related` never returns
`search.thought_too_long`: it splits the text itself.

```text
second-brain: search.not_ready: search is not proven for this vault yet; run vault setup again
```

---

## `notes.mjs fingerprint <vault>`

Takes a content fingerprint of each file. The skill calls it for the named note, the candidates and
the navigation notes **before** reading them, and again for the files it has written (SAD §4).

```sh
node ../../scripts/notes.mjs fingerprint "/Users/<user>/vault" <<'SECOND_BRAIN_FILES'
{ "paths": ["notes/Example thought.md", "maps/Example map.md"] }
SECOND_BRAIN_FILES
```

```json
{
  "files": [
    { "path": "notes/Example thought.md", "fingerprint": "sha256:<64 hex digits>", "id": "<the note's id>" },
    { "path": "maps/Example map.md", "fingerprint": null }
  ]
}
```

`files[]` follows the order of `paths[]`. `fingerprint` is the digest of the file's bytes, or `null`
when no file has exactly that path; the skill proposes nothing that writes to or links such a file.
`id` is the file's `id` property, and is absent when it has none.

| Error code | When | Exit |
|---|---|---|
| `cli.usage` | wrong arguments | 2 |
| `notes.bad_input` | input is not the JSON above, or a path is absolute, leaves the vault or goes through a link | 2 |
| `vault.bad_path`, `vault.not_vault` | as `facts` | 1 |
| `notes.unreadable` | a listed file cannot be read | 1 |

```text
second-brain: notes.unreadable: cannot read notes/Example thought.md; fix its permissions, then retry
```

---

## `notes.mjs changed <vault>`

Says which fingerprinted files are no longer as they were. The skill calls it once, after approval and
before the first write (SAD §4).

```sh
node ../../scripts/notes.mjs changed "/Users/<user>/vault" <<'SECOND_BRAIN_FILES'
{ "files": [{ "path": "notes/Example thought.md", "fingerprint": "sha256:<64 hex digits>", "id": "<the note's id>" }] }
SECOND_BRAIN_FILES
```

```json
{
  "changed": [
    { "path": "notes/Example thought.md", "change": "renamed", "renamedTo": "notes/Renamed thought.md" }
  ]
}
```

| Field | Type | Values |
|---|---|---|
| `changed[]` | array | empty when every file is unchanged |
| `changed[].change` | string | `modified` (other content) \| `renamed` (path gone, and one other note has the same content, else exactly one has the same `id`) \| `missing` (path gone otherwise) |
| `changed[].renamedTo` | string | only with `renamed` |
| `changed[].modified` | boolean | `true`, only with `renamed` found by `id` when the content differs |

`files[].id` in the input is optional: the one `fingerprint` printed.

A path is gone when no file has that name (Unicode composition aside), so a change of letter case
alone is a rename.

Errors: as `fingerprint`.

```text
second-brain: notes.bad_input: send {"files":[{"path":"...","fingerprint":"sha256:..."}]} on stdin
```

The check does not lock the files: a change made between it and the write is not detected (SAD §11,
accepted debt).

---

## What the skill does with the outcome

| Outcome | Skill behaviour |
|---|---|
| `facts`: `none` or `many` | says so, asks which note is meant, changes nothing (AC-10) |
| `facts`: `navigation` | says this command does not connect navigation notes (AC-10b) |
| `related`: `nothingToSearch` | says there is nothing to search; no word search (AC-10c) |
| `related`: exit `0` | says related-note search was used; reads the candidates and navigation notes; names skipped parts and the shortfall, also when nothing is found (AC-01, AC-05, AC-08, AC-09) |
| `related`: exit `1` | presents no result; says what failed and how to fix it; asks whether to use word search (AC-13) |
| exit `2` | corrects the call, or runs `facts` again, and repeats; no word search |
| Owner declines word search | no search, no proposal; says to retry once search works (AC-13b) |
| Owner agrees to word search | searches names and text itself, leaving out the named note, `linked` and navigation notes; says connections may have been missed (AC-13c) |
| `changed` lists a file | writes no item that writes to or links it, says what changed, runs `facts` again, fingerprints and reads the files anew and proposes it again (nothing new for a `missing` file or for what is now recorded); writes the other approved items (AC-12) |

A failure of `facts`, `fingerprint` or `changed` other than the rows above stops the run: the skill
reports it and writes nothing.
