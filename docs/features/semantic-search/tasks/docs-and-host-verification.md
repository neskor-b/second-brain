---
id: T9
title: "Verify the flow in Claude Code and Codex and update the docs"
layer: "docs"
deps: ["T6","T7","T8"]
blocks: []
acs: ["AC-04","AC-06","AC-06b","AC-08","AC-09","AC-10"]
files_hint: ["docs/features/semantic-search/verification.md","docs/architecture-map.md","README.md"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "blocked"
step: "GATE — waiting for the Owner's host runs (verification.md)"
---

# T9 — Verify the flow in Claude Code and Codex and update the docs

## Place in the sequence

- **Blocked by:** T6 — Make the zettelkasten skill search by meaning and ask before word search · T7 — Test reworded, mixed-language and changed-vault retrieval against the real qmd · T8 — Prove search changes no note, follows no nested link and meets the time targets · **Blocks:** nothing · **Wave:** 5.
- **Lane:** own lane.

## Why (user story)

> ### US-04: Know when search is weaker
>
> **As an** Owner
> **I want** to be told when related-note search cannot run and to choose what happens
> **So that** I never mistake a weaker search for a full one
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

It confirms in both hosts that the Owner is told which search was used and chooses what happens.

## Inlined context

> - **How verify:** tests with a stand-in `qmd` for each failure; a prepared index with another model's vectors and one with a note missing vectors; a manual run of the skill in both hosts for the consent behaviour.
>
> — `sad.md §10, QG-1 how verify, verbatim` · full text: [sad.md](../sad.md)

> - The index is refreshed before every search, not after writes (Owner, 2026-12-23, [idea brief](.././idea-brief.md) §7). This supersedes the "after every approved write" wording in the architecture map.
>
> — `sad.md §2, refresh decision, verbatim` · full text: [sad.md](../sad.md)

> | The Codex sandbox may block GPU use or index writes when the vault is outside the working folder | Medium | The skill asks for the host's approval; a blocked run is reported as unable to search; try one real Codex run early | neskor |
>
> — `sad.md §11, Codex sandbox risk, verbatim` · full text: [sad.md](../sad.md)

> | The architecture map still says the index is refreshed after every write and predates the code | Low | Update the wording with this feature; refresh the map with `survey` | neskor |
>
> — `sad.md §11, architecture map, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
>   - Note text leaving the machine through search: not allowed; search runs locally.
>
> — `spec.md §6.1, abuse case, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Outcome | Skill behaviour |
> |---|---|
> | exit `0` | reads the best matches, says related-note search was used and names related notes, or says none was found without claiming none exists (AC-08, AC-09) |
> | `search.thought_too_long` | splits or shortens the text and searches again, without offering word search; asks the Owner to shorten it if it cannot be split; if the Owner will not, as any other exit `1` |
> | any other exit `1` | presents no results; says in the Owner's language what failed and how to fix it; asks whether to use word search (AC-04, AC-05, AC-07) |
> | exit `2` | its own call was wrong: corrects the call and runs it again |
> | Owner declines word search | runs no word search, proposes and writes no new note, says to retry once search works (AC-06) |
> | Owner agrees to word search | searches names and text itself and says in the proposal that related notes may have been missed (AC-06b) |
>
> — `cli.md §What the skill does with the outcome, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-04 — error

> **Given** related-note search cannot run
> **When** the agent tries to search before a proposal
> **Then** the agent tells the Owner in plain words what failed and how to fix it, and asks whether to use word search instead
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — authorization

> **Given** related-note search cannot run and the Owner declines word search
> **When** the agent continues the conversation
> **Then** it runs no word search, proposes and writes no new note, and says the Owner can retry once search works
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-06b — error

> **Given** the Owner agreed to word search
> **When** the agent presents its proposal
> **Then** the proposal says that word search was used and that related notes may have been missed
>
> — `spec.md §5, AC-06b, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — happy path

> **Given** related-note search returned notes
> **When** the agent presents its proposal
> **Then** it says which kind of search was used and names each note it considers related and how it relates, and no note has been created or changed by searching
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — happy path

> **Given** nothing in the vault is related to the thought
> **When** the agent presents its proposal
> **Then** it says which kind of search was used and that no related note was found, without claiming that none exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-10 — happy path

> **Given** many notes changed since the last search
> **When** the refresh runs long
> **Then** the Owner sees progress at least every 30 seconds until results arrive
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] On a temporary vault, in Claude Code and in Codex: the six runs of [verification.md](../verification.md): a full search, a refused search with decline, a refused search with agreement, nothing related, a refresh long enough to show progress, a thought too long to search. Steps the agent cannot drive are run by the Owner
- [ ] `docs/features/semantic-search/verification.md`: record each run, the host and what was said
- [ ] `docs/architecture-map.md`: «refresh after every approved write» → before every search
- [ ] `README.md`: state what search needs and what happens when it cannot run

## Edge cases

| Case | Behaviour |
|---|---|
| A host run cannot be done | Recorded as not verified, never as passed |
| Codex sandbox blocks the run | The skill asks for approval; a blocked run is reported as unable to search |

## Definition of Done

- [ ] verification.md records all six runs in each host (full search, declined and agreed word search, nothing related, long refresh, too long), the docs describe refresh before search, and `npm run check` passes.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
