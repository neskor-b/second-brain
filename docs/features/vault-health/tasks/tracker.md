# Tracker — vault-health

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | [Extract links from one note and skip code](./link-extraction.md) | domain | neskor | M | — | done | COMMIT |
| T2 | [Resolve a link target against the vault file list](./name-matching.md) | domain | neskor | M | T1 | done | COMMIT |
| T3 | [Read headings, blocks, aliases and draft status of a note](./places-and-aliases.md) | domain | neskor | M | T2 | done | COMMIT |
| T4 | [Add the health command: preconditions, vault walk and unchecked files](./health-command-reading.md) | app | neskor | M | — | done | COMMIT |
| T5 | [Report broken and ambiguous links](./link-findings.md) | app | neskor | M | T3, T4 | done | COMMIT |
| T6 | [Report orphan notes and the healthy verdict](./orphans-and-verdict.md) | app | neskor | S | T5 | done | COMMIT |
| T7 | [Split a long report into pages](./report-pages.md) | ports | neskor | M | T6 | done | COMMIT |
| T8 | [Prove the quality targets with fixture vaults and a timed run](./acceptance-fixtures-and-timing.md) | tests | neskor | M | T7 | done | COMMIT |
| T9 | [Add the vault-health skill that runs the check and presents the report](./vault-health-skill-report.md) | app | neskor | M | T4 | done | COMMIT |
| T10 | [Add the link-repair exception to the zettelkasten rules](./zettelkasten-link-repair-exception.md) | app | neskor | S | — | done | COMMIT |
| T11 | [Add the repair flow to the vault-health skill](./vault-health-skill-repair.md) | app | neskor | M | T9, T10 | done | COMMIT |
| T12 | [Fix how code blocks and lists are read](./review-block-reading.md) | domain | neskor | S | — | done | COMMIT |
| T13 | [Fix how inline links are read](./review-inline-links.md) | domain | neskor | S | T12 | done | COMMIT |
| T14 | [Fix how the command treats what it cannot read](./review-unreadable-files.md) | app | neskor | S | — | done | COMMIT |
| T15 | [Close the two gaps in the skill instructions](./review-skill-gaps.md) | app | neskor | S | — | done | COMMIT |
| T16 | [Stop a parenthesised destination from hanging the check](./review-parenthesised-destination.md) | domain | neskor | S | — | done | COMMIT |
| T17 | [Fix how math is read](./review-math-reading.md) | domain | neskor | S | T16 | done | COMMIT |
| T18 | [Forbid reading an outside target during repair](./review-outside-target.md) | app | neskor | S | — | done | COMMIT |

**Total:** 18 tasks (T12–T18 are review follow-ups).
