# Tracker — vault-setup

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | [Probe the QMD and Codex facts that setup depends on](probe-qmd-and-codex.md) | docs | neskor | M | — | blocked | GATE — Codex sandbox probe blocked by auto mode; checklist items 1-4 done; the Codex probe is deferred to roadmap step 9 |
| T2 | [Add the vault marker and vault detection library](vault-marker-state.md) | domain | neskor | S | — | done | COMMIT |
| T3 | [Generate the search settings and run QMD only inside an accepted vault](search-settings-and-qmd-env.md) | infra | neskor | M | T1 | done | COMMIT |
| T4 | [Add the read-only `vault.mjs plan` command](vault-plan.md) | app | neskor | M | T2, T3 | done | COMMIT |
| T5 | [Add `vault.mjs apply` with marker-first repair](vault-apply.md) | app | neskor | M | T4 | done | COMMIT |
| T6 | [Add `qmd.mjs check` for prerequisites, models and index](qmd-check.md) | ports | neskor | M | T2, T3 | done | COMMIT |
| T7 | [Add `qmd.mjs download` and `rebuild`](qmd-download-rebuild.md) | ports | neskor | M | T6 | done | COMMIT |
| T8 | [Add `qmd.mjs trial`, the only command that writes `ready`](qmd-trial.md) | ports | neskor | M | T7 | done | COMMIT |
| T9 | [Write the starting vault agreements and style-profile skeleton](starting-agreements-and-style-profile.md) | docs | neskor | S | — | done | COMMIT |
| T10 | [Write the `vault-setup` skill that runs check, propose, apply, prove, report](vault-setup-skill.md) | wiring | neskor | M | T5, T8, T9 | done | COMMIT |
| T11 | [Add real-QMD end-to-end tests for search scope, repair and self-containment](end-to-end-tests.md) | tests | neskor | M | T5, T8 | done | COMMIT |
| T12 | [Update the project conventions and verify timing in both hosts](docs-and-host-verification.md) | docs | neskor | M | T10, T11 | blocked | Download visibility check and timed Codex run deferred to roadmap step 9 |
| T13 | [Keep cached models on a failed download and report the reason](keep-cached-models.md) | ports | neskor | S | T7 | done | COMMIT |
| T14 | [Refuse linked system folders and an index with other collections](refuse-links-and-foreign-index.md) | ports | neskor | S | T13 | done | COMMIT |
| T15 | [Continue after an interrupted first marker write and keep one error shape](interrupted-marker-and-error-shape.md) | domain | neskor | S | T14 | done | COMMIT |
| T16 | [Clean up an interrupted trial and accept any note name](trial-signals-and-names.md) | ports | neskor | S | T15 | done | COMMIT |
| T17 | [Fix the skill instructions and the language wording](review-text-fixes.md) | docs | neskor | S | T16 | done | COMMIT |
| T18 | [Report the cause of a failed qmd run, not its last line](report-failure-cause.md) | ports | neskor | S | T16 | done | COMMIT |
| T19 | [Pull a model beside local placeholders and pin that cached models survive](pin-cached-models.md) | ports | neskor | S | T18 | done | COMMIT |
| T20 | [Test the link refusal of download, rebuild and trial](test-linked-folders-in-qmd.md) | tests | neskor | S | T19 | done | COMMIT |
| T21 | [Finish the trial when the progress pipe is closed](survive-closed-progress-pipe.md) | ports | neskor | S | T20 | done | COMMIT |
| T22 | [List a qmd that does not run as a missing prerequisite](report-broken-qmd.md) | ports | neskor | S | T21 | done | COMMIT |
| T23 | [Fix the README wording, status and Node version](fix-readme.md) | docs | neskor | S | T22 | done | COMMIT |
| T24 | [Fail the trial when qmd skips the reranker](fail-on-skipped-reranker.md) | ports | neskor | S | T23 | done | COMMIT |
| T25 | [End the download at once when it is stopped](stop-download-on-signal.md) | ports | neskor | S | T24 | done | COMMIT |
| T26 | [Keep qmd warnings out of the reported failure reason](skip-qmd-warnings-in-reason.md) | ports | neskor | S | T25 | done | COMMIT |
| T27 | [Report download progress more often than once a minute](report-progress-often.md) | docs | neskor | S | T26 | done | COMMIT |
| T28 | [Report progress during a rebuild and a trial on a vault with notes](report-rebuild-progress.md) | docs | neskor | S | T27 | done | COMMIT |

**Total:** 28 tasks; T13–T28 are review follow-ups.
