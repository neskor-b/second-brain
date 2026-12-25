# Tracker — link-command

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | [Read vault notes and match a name by path, file name or alias](./note-reading-and-name-matching.md) | domain | neskor | M | — | done | COMMIT |
| T2 | [Find links in both directions and list navigation notes](./links-both-ways-and-navigation-notes.md) | domain | neskor | M | T1 | done | COMMIT |
| T3 | [Add the notes.mjs facts command](./notes-facts-command.md) | ports | neskor | M | T2 | done | COMMIT |
| T4 | [Add the fingerprint and changed commands](./fingerprint-and-changed-commands.md) | ports | neskor | S | T3 | done | COMMIT |
| T5 | [Cut a note to its title and thought and split a long text](./cut-thought-and-split-parts.md) | domain | neskor | S | T2 | done | COMMIT |
| T6 | [Apply the result limit after exclusions](./result-limit-after-exclusions.md) | domain | neskor | S | — | done | COMMIT |
| T7 | [Add qmd.mjs related for a note searched whole](./related-command-whole-note.md) | ports | neskor | M | T3, T5, T6 | done | COMMIT |
| T8 | [Search a too-long note in parts and name what is skipped](./related-long-note-parts.md) | ports | neskor | S | T7 | done | COMMIT |
| T9 | [Write the link skill up to the numbered proposal](./link-skill-find-and-propose.md) | app | neskor | M | T4, T7 | done | COMMIT |
| T10 | [Add approval, change check and writing to the link skill](./link-skill-approve-and-write.md) | app | neskor | S | T4, T9 | done | COMMIT |
| T11 | [State the boundary with link in the zettelkasten skill and README](./zettelkasten-boundary.md) | app | neskor | S | T10 | done | COMMIT |
| T12 | [Test candidates on a linked fixture vault and time the search](./linked-fixture-and-timing.md) | tests | neskor | M | T8 | done | COMMIT |

**Total:** 12 tasks, ~9 person-days.
