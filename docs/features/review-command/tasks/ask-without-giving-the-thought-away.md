---
id: T3
title: "Add the Review question, Draft and hint rules"
layer: "app"
deps: [T2]
blocks: [T4, T9]
acs: ["AC-02", "AC-05", "AC-06", "AC-07"]
files_hint: ["skills/review/SKILL.md", "tests/review-skill.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T3 — Add the Review question, Draft and hint rules

## Place in the sequence

- **Blocked by:** T2 — Add the rules for choosing what to review · **Blocks:** T4 — Add the rules for comparing the Attempt with the note, T9 — Hand review requests from the base skill to the review skill · **Wave:** 3, it needs a chosen note.
- **Lane:** shares `skills/review/SKILL.md`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be asked to recall, predict or apply a thought before it is shown
> **So that** my Attempt shows what I really remember
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task delivers the question itself and what happens before the Attempt.

## Inlined context

> The committed approach: the Owner picks what to review, answers one Review question at a time that does not give the thought away, and only then sees the note and how the Attempt differs from it. Nothing is stored unless the Owner asks, no review history or schedule is kept, and every write goes through an approved Proposal.
>
> — `spec.md §1, committed approach, verbatim` · full text: [spec.md](../spec.md)

> **Chosen:** option 1, and spec AC-05, §6 and §7 now say the rule covers the agent's messages.
>
> — `adr/0003, Decision outcome, abridged` · full text: [adr/0003-protect-the-answer-in-agent-messages-only.md](../adr/0003-protect-the-answer-in-agent-messages-only.md)

>             opt it is a Draft
>                 Review-->>Owner: says it is a Draft, its open claim will not be judged
>             end
>             Review-->>Owner: one Review question that does not state the thought or repeat the title
>             alt does not remember or asks to see
>                 Owner->>Review: chooses a hint or the note
>                 Review-->>Owner: hint or note, not counted as recalled
>
> — `sad.md §6, critical flow 1, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** | Answer protection | 0 Review questions preceded by a statement of the tested thought in the agent's messages |
>
> — `spec.md §6, NFR Answer protection, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** | Pacing | 1 Review question per agent turn |
>
> — `spec.md §6, NFR Pacing, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02 — happy path

> **Given** a vault with permanent notes\
> **When** the Owner names a note or subject to review\
> **Then** the review starts there; if the Owner named a note whose title states the thought, the Review question asks for why, when or an application beyond the title
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — domain invariant: no thought before the Attempt

> **Given** a review has started\
> **When** the agent asks a Review question\
> **Then** it asks one question at a time and, until the Owner has answered, shows no title, note text, Navigation note explanation or recorded difficulty that states the thought. This covers what the agent says to the Owner, not what the agent host shows of the agent's own file reads and commands
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — error

> **Given** the agent has asked a Review question\
> **When** the Owner says they do not remember or asks to see the note\
> **Then** the agent gives a hint or shows the note, as the Owner chooses, and does not treat the thought as recalled
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — domain invariant: a Draft is not an answer key

> **Given** a Draft with an open question\
> **When** the Owner asks to review it\
> **Then** the agent says it is a Draft and does not judge the Attempt against its unsettled claim; Drafts are not offered for review otherwise
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/review/SKILL.md`, add the question rules: one question per turn; recall, prediction, application, comparison or counterexample; never state the thought or repeat a title that states it; for a named note with such a title ask why, when or an application beyond it.
- [ ] Add the before-Attempt rule: no title, note text, Navigation note explanation or recorded difficulty that states the thought, in what the agent says.
- [ ] Add the hint branch (hint or note, as the Owner chooses; not counted as recalled) and the Draft rule (say it is a Draft, do not judge against its unsettled claim, never offer Drafts otherwise).
- [ ] Add one test per rule in `tests/review-skill.test.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| Named note whose title states the thought | Question asks for why, when or an application beyond the title |
| "I don't remember" or "show me" | Hint or note as chosen; thought not treated as recalled |
| Owner asks to review a Draft | Told it is a Draft; its open claim is not judged |
| Host shows file names in tool activity | Outside the rule (ADR-0003) |

## Definition of Done

- [ ] the new checks for AC-02, AC-05, AC-06 and AC-07 in `tests/review-skill.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
