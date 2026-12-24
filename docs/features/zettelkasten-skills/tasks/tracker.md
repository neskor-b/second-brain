# Tracker — zettelkasten-skills

> Status of every task in the epic. `implement` updates **Status** and **Step** after every subagent it runs.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | Show affected and new text in a Proposal and re-read before writing | app | neskor | S | — | done | COMMIT |
| T2 | State the partial-approval rule for links | app | neskor | S | T1 | done | COMMIT |
| T3 | Let agreements only tighten protections and treat source text as content | app | neskor | S | T2 | done | COMMIT |
| T4 | Define Draft content, disagreement Drafts and promotion | app | neskor | S | T3 | done | COMMIT |
| T5 | Ask for acceptance and recording in one question after a write | app | neskor | S | T4 | done | COMMIT |
| T6 | Name explanatory forms and require 3 accepted examples per form | app | neskor | S | T5 | done | COMMIT |
| T7 | Apply Direct mode only on request and define the trial note | app | neskor | S | T6 | done | COMMIT |
| T8 | Add skill-text tests for criteria the skill already meets | tests | neskor | S | T7 | done | COMMIT |
| T9 | Write the headless scenarios and their temporary vault setup | docs | neskor | S | — | done | COMMIT |
| T10 | Run the headless scenarios and record the results | tests | neskor | S | T8, T9 | done | COMMIT |

**Total:** 10 tasks, each at most one day.
