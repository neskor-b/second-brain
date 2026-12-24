---
id: T2
title: "Add the rules for choosing what to review"
layer: "app"
deps: [T1]
blocks: [T3]
acs: ["AC-01", "AC-03"]
files_hint: ["skills/review/SKILL.md", "tests/review-skill.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Add the rules for choosing what to review

## Place in the sequence

- **Blocked by:** T1 — Create the review skill with its triggers and vault check · **Blocks:** T3 — Add the Review question, Draft and hint rules · **Wave:** 2, it fills the skill T1 creates.
- **Lane:** shares `skills/review/SKILL.md`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to name a note or subject, or choose from a few the agent offers
> **So that** I review what matters to me now
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task delivers how a review finds its starting note: nothing named, a subject or a note.

## Inlined context

> - A named note is opened directly; if its title states the thought, the Review question asks for why, when or an application beyond the title. A named subject is searched by meaning through the wrapper, under the base skill's rules for progress and failure, including asking before word search. With nothing named, the agent reads the Navigation notes and note list, without a search.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> - Only permanent notes are offered or count as notes on a subject. A Draft is reviewed only when the Owner asks for it.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

>                 break Owner declines word search
>                     Review-->>Owner: no review of this subject, a note can still be named
>                 end
>
> — `sad.md §6, critical flow 1, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** | Answer protection | 0 Review questions preceded by a statement of the tested thought in the agent's messages |
>
> — `spec.md §6, NFR Answer protection, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** QMD is reached only through `scripts/qmd.mjs`
>
> — `sad.md §2, Technical constraints, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy path

> **Given** a vault with permanent notes\
> **When** the Owner asks for a Learning review without naming a note or subject\
> **Then** the agent offers a few subjects or Navigation notes from the vault, worded so that none states a thought, and starts with the one the Owner picks
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — error

> **Given** the vault holds no permanent note on the named subject, or none at all\
> **When** the Owner asks for a review\
> **Then** the agent says so, offers other subjects if there are any, and asks no question made from its own knowledge
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/review/SKILL.md`, add the three entries: nothing named (read maps and the note list, no search, offer a few subjects or Navigation notes worded so none states a thought, start with the pick); subject named (meaning search, permanent notes kept); note named (open it).
- [ ] Point the subject search at the base skill's Related-note search section for the command, progress and failure; do not copy it. State the review outcome of a declined word search: no review of this subject, a note can still be named.
- [ ] Add the empty case: say so, offer other subjects if any, ask no question from the agent's own knowledge.
- [ ] Add one test per rule in `tests/review-skill.test.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| No permanent note at all | Says so, asks no question |
| No permanent note on the named subject | Says so, offers other subjects if there are any |
| Meaning search cannot run | Says why, asks before word search |
| Owner declines word search | No review of this subject; a note can still be named |
| Only Drafts on the subject | Counts as no permanent note; Drafts are not offered |

## Definition of Done

- [ ] the new checks for AC-01 and AC-03 in `tests/review-skill.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
