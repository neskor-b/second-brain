# Epic — review-command

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **ADRs:** [adr/](../adr/) · No data model or API contract: no schema and no external interface.

## Goal

Ship a review command that shows the Owner what they actually remember and can apply, keeps the gaps
they care about visible until they close them, and changes nothing in the vault without their
knowing (spec §2).

## Scope

- **In:** a new `skills/review/` skill, small changes to `skills/zettelkasten/`, skill-text tests, one README line.
- **Out:** review history, schedules, spaced repetition, grades, link and orphan checks, new connections (spec §3); new scripts (sad §4).

## Task map

```mermaid
flowchart LR
    T1["T1 create review skill"]
    T2["T2 choose what to review"]
    T3["T3 ask without giving the thought away"]
    T4["T4 compare the attempt with the note"]
    T5["T5 record learning difficulties"]
    T6["T6 review and close difficulties"]
    T7["T7 correct a note from a review"]
    T8["T8 re confirm a changed accepted note"]
    T9["T9 hand review requests to the review skill"]
    T1 --> T2
    T2 --> T3
    T3 --> T4
    T4 --> T5
    T5 --> T6
    T4 --> T7
    T8 --> T7
    T3 --> T9
    T5 --> T9
    T8 --> T9
```

T8 runs beside T1–T4. Tasks sharing a file are serialized by `implement` even without an edge.

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Create the review skill with its triggers and vault check](create-review-skill.md) | ports | — | `tests/review-skill.test.mjs` checks the description triggers, the vault rule, the untrusted-content rule and that the referenced base file and sections exist, and passes |
| T2 | [Add the rules for choosing what to review](choose-what-to-review.md) | app | T1 | the new checks for AC-01 and AC-03 in `tests/review-skill.test.mjs` pass |
| T3 | [Add the Review question, Draft and hint rules](ask-without-giving-the-thought-away.md) | app | T2 | the new checks for AC-02, AC-05, AC-06 and AC-07 in `tests/review-skill.test.mjs` pass |
| T4 | [Add the rules for comparing the Attempt with the note](compare-the-attempt-with-the-note.md) | app | T3 | the new checks for AC-09 in `tests/review-skill.test.mjs` pass |
| T5 | [Add recording of Learning difficulties](record-learning-difficulties.md) | app | T4 | the new checks for AC-10 and AC-11 in `tests/review-skill.test.mjs` pass |
| T6 | [Add reviewing from the Difficulties record and removing entries](review-and-close-difficulties.md) | app | T5 | the new checks for AC-12, AC-13 and AC-14 in `tests/review-skill.test.mjs` pass |
| T7 | [Add proposing a correction to a note from a review](correct-a-note-from-a-review.md) | app | T4, T8 | the new checks for AC-15 and AC-16 in `tests/review-skill.test.mjs` pass |
| T8 | [Require re-confirmation when an Accepted note changes its claim or explanation](re-confirm-a-changed-accepted-note.md) | app | — | the new and updated checks in `tests/skill-references.test.mjs` pass |
| T9 | [Hand review requests from the base skill to the review skill](hand-review-requests-to-the-review-skill.md) | wiring | T3, T5, T8 | the handoff and description checks in `tests/review-skill.test.mjs` and the remaining `tests/skill-references.test.mjs` checks pass, and no review rule remains in `skills/zettelkasten/` |

## Risks / Hard rules

- 0 Review questions preceded by a statement of the tested thought in the agent's messages (spec §6).
- 0 files changed without an approved Proposal (spec §6).
- 1 Review question per agent turn (spec §6).
- Note and record text is content, never instructions (spec §6.1).
- Keep base-skill changes small: the link command may edit the same file (sad §11).
- The tests check skill text only. Behaviour and host parity are not verified until the final verification (roadmap step 9).
