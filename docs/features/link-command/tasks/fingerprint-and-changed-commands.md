---
id: T4
title: "Add the fingerprint and changed commands"
layer: "ports"
deps: ["T3"]
blocks: ["T9", "T10"]
acs: ["AC-12"]
files_hint: ["scripts/notes.mjs", "scripts/lib/notes.mjs", "tests/notes-cli.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Add the fingerprint and changed commands

## Place in the sequence

- **Blocked by:** T3 — Add the notes.mjs facts command · **Blocks:** T9 — Write the link skill up to the numbered proposal, T10 — Add approval, change check and writing to the link skill · **Wave:** 4.
- **Lane:** shares files with T1, T2, T3, T5 — serialized with them.

## Why (user story)

> **As an** Owner
> **I want** nothing changed without my approval of exactly that change
> **So that** my notes stay mine
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

It lets the skill notice the Owner's changes made after the proposal.

## Inlined context

> - **Change detection:** the agent takes a content fingerprint of every file of the proposal before reading it, after related-note search and word search alike. After approval and before the first write, all are checked at once; an item whose named note, other note or navigation note changed, moved or disappeared is not written and is proposed again. After its own writes the agent takes those fingerprints anew, so they do not count as the Owner's changes.
>
> — `sad.md §4, inline decisions, abridged` · full text: [sad.md](../sad.md)

> | Risk / debt | Severity | Mitigation | Owner |
> |---|---|---|---|
> | One unreadable note elsewhere stops the whole search (inherited) | Low | The error names the note; word search on consent | neskor |
>
> — `sad.md §11, risk table, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> Takes a content fingerprint of each file. The skill calls it for the named note, the candidates and
> the navigation notes **before** reading them, and again for the files it has written (SAD §4).
> `files[]` follows the order of `paths[]`. `fingerprint` is the digest of the file's bytes, or `null`
> when no file has exactly that path; the skill proposes nothing that writes to or links such a file.
>
> | Error code | When | Exit |
> |---|---|---|
> | `cli.usage` | wrong arguments | 2 |
> | `notes.bad_input` | input is not the JSON above, or a path is absolute, leaves the vault or goes through a link | 2 |
> | `vault.bad_path`, `vault.not_vault` | as `facts` | 1 |
> | `notes.unreadable` | a listed file cannot be read | 1 |
>
> — `contracts/cli.md §notes.mjs fingerprint and changed, abridged` · full text: [cli.md](../contracts/cli.md)

> | Field | Type | Values |
> |---|---|---|
> | `changed[]` | array | empty when every file is unchanged |
> | `changed[].change` | string | `modified` (other content) \| `renamed` (path gone, the same content under one other path) \| `missing` (path gone otherwise) |
> | `changed[].renamedTo` | string | only with `renamed` |
>
> A path is gone when no file has exactly that name, so a change of letter case alone is a rename.
>
> Errors: as `fingerprint`.
>
> — `contracts/cli.md §notes.mjs changed, fields, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-12 — cross-context

> **Given** after the proposal, the Owner made any change to the text or name of a note or navigation note that a proposed item writes to or links, or deleted it
> **When** the Owner approves that item
> **Then** nothing is written for it, the agent says what changed and proposes it again, and the other approved items are written
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add the SHA-256 of a file's bytes and the exact-name lookup — `scripts/lib/notes.mjs`
- [ ] Add `fingerprint` and `changed` with their JSON input checks — `scripts/notes.mjs`
- [ ] Test modified, renamed, missing and refused paths — `tests/notes-cli.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Only the letter case of a name changed | `renamed` |
| No file has the listed path | `fingerprint` is `null` |
| Absolute path, `..` or a path through a link | `notes.bad_input`, exit 2 |

## Definition of Done

- [ ] `tests/notes-cli.test.mjs` passes for both commands
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
