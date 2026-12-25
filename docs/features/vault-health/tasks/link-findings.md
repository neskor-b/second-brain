---
id: T5
title: "Report broken and ambiguous links"
layer: "app"
deps: ["T3", "T4"]
blocks: ["T6"]
acs: ["AC-01", "AC-02", "AC-03", "AC-08", "AC-07"]
files_hint: ["scripts/health.mjs", "tests/health.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Report broken and ambiguous links

## Place in the sequence

- **Blocked by:** T3 — Read headings, blocks, aliases and draft status of a note, T4 — Add the health command: preconditions, vault walk and unchecked files · **Blocks:** T6 — Report orphan notes and the healthy verdict · **Wave:** 4.
- **Lane:** shares `scripts/health.mjs` with T4, T6, T7; `tests/health.test.mjs` with T4, T6, T7, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** a list of links that no longer lead anywhere
> **So that** I can repair navigation before I forget what each link meant
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task turns the parsed and resolved links into the findings the Owner reads.

## Inlined context

> | Report | `vault`, `complete`, `healthy`, `counts` (notes checked and not checked, findings by kind); `unchecked` with reasons; `broken` grouped by missing target, each with its kind (note, file, place, outside), alias holders and every link (note, line, text as written); `ambiguous` with candidates; `orphans` with a draft flag. Nothing is cut off or hidden between runs | here |
>
> — `sad.md §8, «Report» row, verbatim` · full text: [sad.md](../sad.md)

> ```
> alt several files match
> S->>S: record as ambiguous with every candidate
> else the target is outside the vault
> S->>S: record as broken, outside, without reading there
> else nothing matches
> S->>S: record as broken, grouped by missing target
> S->>S: name the notes that carry the alias
> else one match but the heading or block is missing
> S->>S: record as broken, the target exists but the place does not
> ```
>
> — `sad.md §6, flow 3, link loop, abridged` · full text: [sad.md](../sad.md)

> 3. **The script states facts, the skill judges.** The report names what is broken and why, the candidates of an ambiguous link and the notes that carry a missing name as an alias. It never guesses a target from a similar name. The skill treats a target as evident only when it can cite a fact for it; otherwise it asks.
>
> — `sad.md §4, choice 3, verbatim` · full text: [sad.md](../sad.md)

> | Not checked | Symbolic links (folders are not entered, files are not read), unreadable files and folders. Any of them outside `_system/` and hidden folders makes the report incomplete; inside those nothing does. The skill then says that a broken link or an orphan may be explained by what was not read. A symbolic link to a file still counts as an existing name | here |
>
> — `sad.md §8, «Not checked» row, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Field | Type | Meaning |
> |---|---|---|
> | `unchecked[].path` | string | what was not read |
> | `unchecked[].type` | `file` \| `folder` | |
> | `unchecked[].reason` | `unreadable` \| `symlink` | the system folder and hidden folders are never listed (AC-06) |
> | `broken[].kind` | `note` \| `file` \| `place` \| `outside` | no such note; no such attachment or other file; the note or file exists but the heading or block does not (AC-02); the path leaves the vault (AC-01) |
> | `broken[].target` | string | the missing target, the key of the group. For `place`: the existing file's path, `#`, then the missing place. Otherwise the target as written in the first link of the group |
> | `broken[].aliasHolders[]` | string | notes that carry the missing name as an alias (AC-08); empty otherwise |
> | `broken[].links[].note` | string | the note that holds the link |
> | `broken[].links[].line` | integer ≥ 1 | line of the link in that file |
> | `broken[].links[].text` | string | the link as written (AC-01) |
> | `ambiguous[].note`, `.line`, `.text` | | as for a broken link |
> | `ambiguous[].candidates[]` | string, at least 2 | every file the name fits (AC-03) |
> | `orphans[].note` | string | a note with no link to or from another existing note (AC-04, AC-05) |
> | `orphans[].draft` | boolean | the note's `status` property is `draft` (AC-04) |
>
> — `contracts/cli.md §Findings, field table, verbatim` · full text: [cli.md](../contracts/cli.md)

> Links with the same missing target, compared as names are (SAD §8 Name matching), form one group of
> `broken`. What counts as a link, a connection and a note is fixed by SAD §8 and is not repeated here.
>
> — `contracts/cli.md §Findings, grouping, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-01 — happy path

> **Given** the Owner's vault holds a note with a link or an embed whose note or file does not exist, or lies outside the vault
> **When** the Owner asks for a health check
> **Then** the report names the note that holds the link and the link as written, and groups repeated links to the same missing name
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 — happy path, missing place inside a note

> **Given** a link points to an existing note but to a heading or block that the note does not have
> **When** the Owner asks for a health check
> **Then** the report lists it as broken and says that the note exists but the place in it does not
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — domain invariant, one name must mean one target

> **Given** two files in the vault share a name and a link uses only that name
> **When** the Owner asks for a health check
> **Then** the report lists the link as ambiguous, apart from broken links, and names every candidate
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — error, alias used as a target

> **Given** a link uses only another note's alias, not its name
> **When** the Owner asks for a health check
> **Then** the report lists the link as broken and names the note that carries that alias
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — domain invariant, no false alarm

> **Given** the vault holds valid links with display text, links to existing attachments, embeds, names differing only in letter case or in how the same letters are stored, and link-like text inside code
> **When** the Owner asks for a health check
> **Then** none of them is reported as broken, and links inside code connect nothing
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `scripts/health.mjs` resolve every link through `scripts/lib/links.mjs`
- [ ] Fill `broken` (kinds `note`, `file`, `place`, `outside`), grouped by target, with `aliasHolders`
- [ ] Fill `ambiguous` with every candidate; add `counts.broken.*` and `counts.ambiguous` (count links, not groups)
- [ ] Do not check places in a file that was not read
- [ ] Extend `tests/health.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Same missing name written in different case | One group |
| Link uses only an alias | Broken, alias holder named |
| Link to a file in `_system/` | Not broken |
| Link to a symbolic link to a file | The name counts as existing |
| Two candidates | Ambiguous, never counted as broken |

## Definition of Done

- [ ] `tests/health.test.mjs` passes for every broken kind, grouping, ambiguity, alias holders and no finding on valid links.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
