# Tracker — semantic-search

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | Probe what qmd 2.9.0 reports for a full and a weakened search | docs | neskor | S | — | done | COMMIT |
| T2 | Add query-text preparation and result shaping in scripts/lib/search.mjs | domain | neskor | S | — | done | COMMIT |
| T3 | Check that every non-empty indexed note is fully embedded by the chosen model | infra | neskor | S | T1 | done | COMMIT |
| T4 | Add `qmd.mjs search <vault>`: preconditions, refresh, query and progress | ports | neskor | M | T2 | done | COMMIT |
| T5 | Make `search` fail closed unless every part of the search left evidence | ports | neskor | S | T1, T3, T4 | done | COMMIT |
| T6 | Make the zettelkasten skill search by meaning and ask before word search | app | neskor | M | T5 | done | COMMIT |
| T7 | Test reworded, mixed-language and changed-vault retrieval against the real qmd | tests | neskor | M | T5 | done | COMMIT |
| T8 | Prove search changes no note, follows no nested link and meets the time targets | tests | neskor | S | T5 | done | COMMIT |
| T9 | Verify the flow in Claude Code and Codex and update the docs | docs | neskor | S | T6, T7, T8 | blocked | GATE — waiting for the Owner's host runs (verification.md) |
| T10 | Close the review findings in search | ports | neskor | S | T8 | done | COMMIT |
| T11 | Search without query expansion | ports | neskor | S | T10 | done | COMMIT |
| T12 | Close the second review's findings | ports | neskor | S | T11 | done | COMMIT |
| T13 | Close the third review's findings | ports | neskor | S | T12 | done | COMMIT |
| T14 | Close the fourth review's findings | ports | neskor | S | T13 | done | COMMIT |

**Total:** 14 tasks, ~6 person-days.
