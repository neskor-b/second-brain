---
id: T8
title: "Prove the quality targets with fixture vaults and a timed run"
layer: "tests"
deps: ["T7"]
blocks: []
acs: ["AC-01", "AC-02", "AC-03", "AC-04", "AC-05", "AC-06", "AC-07", "AC-08", "AC-09", "AC-13"]
files_hint: ["tests/fixtures/vault-health/", "tests/health.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Prove the quality targets with fixture vaults and a timed run

## Place in the sequence

- **Blocked by:** T7 — Split a long report into pages · **Blocks:** — · **Wave:** 7.
- **Lane:** shares `tests/health.test.mjs` with T4, T5, T6, T7 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task is the evidence that a clean report can be believed.

## Inlined context

> | Health check duration | ≤ 5 s for a vault of 1,000 notes | timed run on a generated vault on the Owner's Mac |
> | Files changed by a check | 0 | vault contents compared before and after in tests |
> | False findings on valid writing | 0 | fixture vault with every valid case of AC-07 |
> | Seeded problems found | 100% | fixture vault with each case of AC-01 to AC-06 and AC-08 |
> | Notes accounted for | 100% are either checked or named as not checked | counts compared with the fixture vault |
>
> — `spec.md §6, NFR rows, verbatim` · full text: [spec.md](../spec.md)

> - **How verify:** "fixture vault with every valid case of AC-07" (spec §6), plus escaped table pipes, percent-encoded and angle-bracket targets, and code inside callouts; names differing in Unicode form are created by the test at run time, so that Git cannot normalise them.
>
> — `sad.md §10, QG-1, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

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

### AC-04 — happy path

> **Given** a thought note, map or source record links to no other note and no other note links to it
> **When** the Owner asks for a health check
> **Then** the report lists it as an orphan note and says whether it is a draft
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — domain invariant, what counts as a connection

> **Given** one note has only outgoing links to existing notes, and another has only a link to itself, a broken link and an ambiguous link
> **When** the Owner asks for a health check
> **Then** the first note is not listed as an orphan note and the second one is
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — error, partial reading

> **Given** a file inside the checked part of the vault cannot be read, or a folder there is a symbolic link and is not entered
> **When** the Owner asks for a health check
> **Then** the report names what was not checked, says the result is incomplete, and does not call the vault healthy; the system folder and hidden folders are never checked and do not make a result incomplete
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — domain invariant, no false alarm

> **Given** the vault holds valid links with display text, links to existing attachments, embeds, names differing only in letter case or in how the same letters are stored, and link-like text inside code
> **When** the Owner asks for a health check
> **Then** none of them is reported as broken, and links inside code connect nothing
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — error, alias used as a target

> **Given** a link uses only another note's alias, not its name
> **When** the Owner asks for a health check
> **Then** the report lists the link as broken and names the note that carries that alias
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — happy path, healthy vault

> **Given** every note was read and nothing is broken, ambiguous or orphaned
> **When** the Owner asks for a health check
> **Then** the report says so and states how many notes were checked
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — authorization, check is read-only

> **Given** the Owner asked only for a health check
> **When** the check finishes
> **Then** no file in the vault has been created, changed or removed
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add `tests/fixtures/vault-health/` with a vault of every valid AC-07 case and a vault with every seeded problem of AC-01 to AC-06 and AC-08
- [ ] Create symbolic links, unreadable files and NFC/NFD names at run time in `tests/health.test.mjs`, on a temporary copy
- [ ] Assert exact findings, note counts and an unchanged snapshot
- [ ] Generate 1,000 notes in a temporary folder and assert one page run takes at most 5 s

## Edge cases

| Case | Behaviour |
|---|---|
| Git normalises a Unicode name | Avoided: created at run time |
| Fixture link targets outside the vault | Reported `outside`, never read |
| Test leaves a file unreadable | Permissions restored before cleanup |

## Definition of Done

- [ ] `npm test` passes with both fixture vaults (0 false findings, 100% seeded found) and the 1,000-note run within 5 s.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
