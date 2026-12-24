# Tracker — review-command

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | [Create the review skill with its triggers and vault check](create-review-skill.md) | ports | neskor | S | — | done | COMMIT |
| T2 | [Add the rules for choosing what to review](choose-what-to-review.md) | app | neskor | S | T1 | done | COMMIT |
| T3 | [Add the Review question, Draft and hint rules](ask-without-giving-the-thought-away.md) | app | neskor | M | T2 | done | COMMIT |
| T4 | [Add the rules for comparing the Attempt with the note](compare-the-attempt-with-the-note.md) | app | neskor | S | T3 | done | COMMIT |
| T5 | [Add recording of Learning difficulties](record-learning-difficulties.md) | app | neskor | S | T4 | done | COMMIT |
| T6 | [Add reviewing from the Difficulties record and removing entries](review-and-close-difficulties.md) | app | neskor | S | T5 | done | COMMIT |
| T7 | [Add proposing a correction to a note from a review](correct-a-note-from-a-review.md) | app | neskor | S | T4, T8 | done | COMMIT |
| T8 | [Require re-confirmation when an Accepted note changes its claim or explanation](re-confirm-a-changed-accepted-note.md) | app | neskor | M | — | done | COMMIT |
| T9 | [Hand review requests from the base skill to the review skill](hand-review-requests-to-the-review-skill.md) | wiring | neskor | S | T3, T5, T8 | done | COMMIT |

**Total:** 9 tasks, ~3 person-days.
