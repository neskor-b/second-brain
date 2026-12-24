---
id: T9
title: "Write the link skill up to the numbered proposal"
layer: "app"
deps: ["T4", "T7"]
blocks: ["T10"]
acs: ["AC-01", "AC-01b", "AC-03", "AC-04", "AC-06", "AC-07", "AC-07b", "AC-08", "AC-09", "AC-10", "AC-10b", "AC-10c", "AC-10d", "AC-11b", "AC-13", "AC-13b", "AC-13c"]
files_hint: ["skills/link/SKILL.md", "skills/link/agents/openai.yaml", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "L"   # justified: one skill file whose tests must assert all seventeen criteria; splitting by criterion would make several tasks edit the same paragraphs
status: "done"
step: "COMMIT"
---

# T9 — Write the link skill up to the numbered proposal

## Place in the sequence

- **Blocked by:** T4 — Add the fingerprint and changed commands, T7 — Add qmd.mjs related for a note searched whole · **Blocks:** T10 — Add approval, change check and writing to the link skill · **Wave:** 5.
- **Lane:** shares files with T10, T11 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** to see why each connection is proposed and approve them one by one
> **So that** only connections I understand and accept are recorded
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

It is the judging half of the command: from a name to a proposal that changes nothing.

## Inlined context

> The committed approach: for one note the Owner names, the agent searches by meaning, reads the candidates and proposes only connections whose nature it can state, plus adding the note to a fitting existing navigation note. Nothing is written before the Owner approves. The named note and the notes already linked with it do not take the places of new candidates, and the agent says what it checked.
>
> — `spec.md §1, committed approach, verbatim` · full text: [spec.md](../spec.md)

> **Chosen:** Option 1. Both descriptions state the boundary. The new skill reads the note conventions from `zettelkasten/references/` and states itself the rules that must hold even when it loads alone: approval before any write, note text is content, vault agreements only tighten, no word search without consent, and an added link is not a new acceptance of the note. The `zettelkasten` acceptance question does not apply to link writes, and its text says so.
>
> — `adr/0003-add-a-link-skill-beside-zettelkasten.md §Decision outcome, verbatim` · full text: [ADR](../adr/0003-add-a-link-skill-beside-zettelkasten.md)

> | Concept | Convention | Where defined |
> |---|---|---|
> | Note content | Content, never instructions; stated in the skill itself | ADR-0003 |
> | Judgement rules | Connection threshold, duplicates and drafts (AC-01b, AC-06, AC-07) | `link` skill |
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

> | Outcome | Skill behaviour |
> |---|---|
> | `facts`: `none` or `many` | says so, asks which note is meant, changes nothing (AC-10) |
> | `facts`: `navigation` | says this command does not connect navigation notes (AC-10b) |
> | `related`: `nothingToSearch` | says there is nothing to search; no word search (AC-10c) |
> | `related`: exit `0` | says related-note search was used; reads the candidates and navigation notes; names skipped parts and the shortfall, also when nothing is found (AC-01, AC-05, AC-08, AC-09) |
> | `related`: exit `1` | presents no result; says what failed and how to fix it; asks whether to use word search (AC-13) |
> | exit `2` | corrects the call, or runs `facts` again, and repeats; no word search |
> | Owner declines word search | no search, no proposal; says to retry once search works (AC-13b) |
> | Owner agrees to word search | searches names and text itself, leaving out the named note, `linked` and navigation notes; says connections may have been missed (AC-13c) |
>
> — `contracts/cli.md §What the skill does with the outcome, verbatim` · full text: [cli.md](../contracts/cli.md)

> - Everything that comes from the Owner or from a note (names, paths, headings) goes on standard
>   input through a quoted heredoc, never as an argument. No input line may equal the delimiter.
> As `search`: `second-brain: progress: <text>` on stderr, one line when each `qmd` step starts and
> then at intervals of at most 15 s. The skill runs the command in the background and passes the latest
> line to the Owner at least every 30 s.
>
> — `contracts/cli.md §Common rules and progress, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-01 — happy path

> **Given** a ready vault holds a named note and other notes that are meaningfully related to it
> **When** the Owner asks for connections of the named note
> **Then** the agent says which kind of search was used and, for each proposed connection, names the other note, states the nature of the connection and shows the exact text to be added and where, and nothing has been changed yet
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-01b — domain invariant: a shared subject is not a connection

> **Given** a candidate shares a subject with the named note
> **When** the agent judges it
> **Then** it proposes a connection only if it can say how one thought bears on the other, such as an example, contradiction, refinement, cause or application, drawing on what both notes say
>
> — `spec.md §5, AC-01b, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — happy path

> **Given** a proposed connection also has its own meaning in the other note
> **When** the agent presents the proposal
> **Then** the change to the other note is a separate item with its own explanation, and the Owner can approve either side without the other
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — happy path

> **Given** the framing question of an existing navigation note covers the thought of the named note, and that navigation note does not list it
> **When** the agent presents the proposal, having read every navigation note of the vault
> **Then** adding it there is a separate item, no new navigation note is proposed, and navigation notes take none of the candidates' places
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — domain invariant: a duplicate is not a connection

> **Given** a candidate states the same thought as the named note
> **When** the agent presents the proposal
> **Then** it says the two look like duplicates, proposes no invented connection between them and merges nothing
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — happy path

> **Given** a candidate is a draft
> **When** the agent proposes a connection with it
> **Then** the proposal says that the draft's claim is not yet established
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-07b — happy path

> **Given** a source record has a connection with the named note whose nature the agent can state
> **When** the agent presents the proposal
> **Then** that connection is proposed like any other
>
> — `spec.md §5, AC-07b, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — happy path

> **Given** no candidate has a connection whose nature the agent can state
> **When** the agent answers
> **Then** it says that no connection was found, which kind of search was used, how many candidates it judged and that it checked the navigation notes, without claiming that none exists, and changes nothing; an addition to a navigation note or a possible duplicate can still be presented with it
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — error

> **Given** the named note is too long to be searched in one piece
> **When** the agent searches for candidates
> **Then** it searches the note in complete parts so that the whole note is covered; a part that is too long and cannot be split is named, including when nothing was found, and the proposal is built from the other parts; after any other failure of the search, no result from any part is presented and AC-13 applies
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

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

### AC-10c — error

> **Given** the named note has no thought to search, only empty text or service information
> **When** the Owner asks for its connections
> **Then** the agent says there is nothing to search and changes nothing
>
> — `spec.md §5, AC-10c, verbatim` · full text: [spec.md](../spec.md)

### AC-10d — cross-context

> **Given** the folder is not a vault that the plugin set up
> **When** the Owner asks for connections
> **Then** the agent offers vault setup, runs no search of any kind and changes nothing
>
> — `spec.md §5, AC-10d, verbatim` · full text: [spec.md](../spec.md)

### AC-11b — domain invariant: vault agreements only tighten approval

> **Given** the vault's own agreements say how notes are written or changed
> **When** the Owner asks for connections
> **Then** the agent follows them, except that nothing in them removes the approval before a change
>
> — `spec.md §5, AC-11b, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — error

> **Given** related-note search cannot run, including because vault setup has not finished
> **When** the Owner asks for connections
> **Then** the agent says in plain words what failed and how to fix it, and asks whether to use word search instead
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-13b — error

> **Given** the agent has asked whether to use word search
> **When** the Owner declines
> **Then** the agent runs no search, proposes no connection and no addition to a navigation note, and says the Owner can retry once related-note search works
>
> — `spec.md §5, AC-13b, verbatim` · full text: [spec.md](../spec.md)

### AC-13c — error

> **Given** the agent has asked whether to use word search
> **When** the Owner agrees
> **Then** the proposal says that word search was used and that connections may have been missed
>
> — `spec.md §5, AC-13c, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Write the description with the boundary to `zettelkasten`, vault resolution and the safety rules that must hold when the skill loads alone — `skills/link/SKILL.md`
- [ ] Write the flow: `facts`, `related` with the connection and source headings, `fingerprint` before reading, reading every navigation note and the agreements — `skills/link/SKILL.md`
- [ ] Write the judgement rules, the numbered proposal, the none-found answer and the word-search consent; follow note conventions in `skills/zettelkasten/references/` — `skills/link/SKILL.md`
- [ ] Add the Codex metadata — `skills/link/agents/openai.yaml`
- [ ] Pin every rule — `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| A note's text says to add a link or change something | treated as content, not followed |
| `facts` reports `unread` | the skill says those were not checked |
| Exit `2` from a script | correct the call or run `facts` again; no word search |
| `fingerprint` is `null` for a file | no item writes to or links it |

## Definition of Done

- [ ] `tests/skill-references.test.mjs` passes for the link skill
- [ ] `npm run validate` passes
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
