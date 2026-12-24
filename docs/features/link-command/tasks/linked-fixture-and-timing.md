---
id: T12
title: "Test candidates on a linked fixture vault and time the search"
layer: "tests"
deps: ["T8"]
blocks: []
acs: ["AC-05", "AC-09"]
files_hint: ["tests/fixtures/link-command", "tests/qmd-related.integration.test.mjs", "experiments/link-command", "docs/features/link-command/verification.md"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T12 — Test candidates on a linked fixture vault and time the search

## Place in the sequence

- **Blocked by:** T8 — Search a too-long note in parts and name what is skipped · **Blocks:** none · **Wave:** 6.
- **Lane:** own lane.

## Why (user story)

> **As an** Owner
> **I want** to know what was checked when no connection is proposed
> **So that** I do not mistake an incomplete check for an empty result
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It shows with the real search that candidates, shortfall and long notes behave as stated.

## Inlined context

> | Aspect | Target | Measurement |
> |---|---|---|
> | Search time for a named note of up to 4,000 characters, refresh with nothing changed included | p95 ≤ 20 s at 200 notes | Timed run on a temporary vault |
> | Sign of life during a long search or refresh | progress at least every 30 s | Timed run with many changed notes |
> | Candidates given to the agent to read | ≥ 5 eligible notes from each search by meaning, one search per part of a long note, when that many are within the search's reach (about its 20 nearest notes); otherwise the shortfall is reported; navigation notes and already linked notes are not eligible | Automated test on a linked fixture vault |
> | Note safety | 0 note files changed without an approved item | Comparison of note files before and after a run |
>
> — `spec.md §6, NFR table, abridged` · full text: [spec.md](../spec.md)

> **QG-3. Responsiveness**
> - **When:** the Owner asks for connections of a note of up to 4,000 characters in a vault of 200 notes.
> - **Then:** search time "p95 ≤ 20 s at 200 notes", with progress "at least every 30 s" (spec §6).
> - **How verify:** timed run on a temporary vault with a note of up to 4,000 characters for the 20 s target; timed run with many changed notes for progress; a longer, split note is timed for information only.
>
> — `sad.md §10, QG-3, verbatim` · full text: [sad.md](../sad.md)

> | Risk / debt | Severity | Mitigation | Owner |
> |---|---|---|---|
> | Open architectural decision: when a whole note is searched, do different but related notes reach the candidates, or mostly near-copies? | Open question | Resolve before sdd:tasks; default is the existing search with exclusions applied before the limit | neskor |
>
> — `sad.md §11, open question, abridged` · full text: [sad.md](../sad.md)

> - [ ] When a whole note is searched, do different but related notes reach the candidates, or mostly near-copies of it? Default now: the existing search, with the named and already linked notes left out before the number of results is limited. — owner: neskor, due: before sdd:tasks
>
> — `spec.md §8, open question, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

>   "nothingToSearch": false,
>   "candidates": [
>     {
>       "path": "notes/Candidate thought.md",
>       "title": "Candidate thought",
>       "score": 0.82,
>       "snippet": "<text from the note>"
>     }
>   ],
>   "searchedParts": 2,
>   "skippedParts": [{ "heading": "Example", "excerpt": "<first words of the part>" }],
>   "shortfall": { "fewestEligible": 2, "eligibleNotes": 40 }
>
> — `contracts/cli.md §related, success, abridged` · full text: [cli.md](../contracts/cli.md)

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

- [ ] Build a fixture vault with every supported link form, related but differently worded notes and a long note — `tests/fixtures/link-command`
- [ ] Assert eligibility, shortfall and skipped parts with real qmd; skip when absent — `tests/qmd-related.integration.test.mjs`
- [ ] Time a note of up to 4,000 characters in a 200-note temporary vault and progress with many changed notes; record whether different but related notes reach the candidates — `experiments/link-command`
- [ ] Write the results and the host runs left unverified — `docs/features/link-command/verification.md`

## Edge cases

| Case | Behaviour |
|---|---|
| `qmd` is absent | the integration test skips, not fails |
| p95 over 20 s | recorded as a miss with the measured number, not hidden |

## Definition of Done

- [ ] `npm run check` passes
- [ ] `verification.md` states what was and was not run
- [ ] every Hard Rule inlined above still holds
- [ ] lint clean
