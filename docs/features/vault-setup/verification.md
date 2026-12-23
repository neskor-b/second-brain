# Verification — vault-setup (T12)

Run 2026-12-22 on the Owner's Mac. **Status: all runs done; the Codex run is the Owner's report, without timings.**

## Claude Code, repeated on the current code — passed

Added by the round-4 review, last run on 2026-12-23, on the skill text committed as 1a3394f. Claude Code 2.1.356, headless
(`claude -p`), plugin loaded with `--plugin-dir`, user MCP servers off, tools limited to `node`,
reading and writing. Disposable folders; prompts in Ukrainian; the reviewing agent answered the
approval prompts, not the Owner. Models were already in the Owner's cache (the plugin ignores
`XDG_CACHE_HOME`), so nothing was downloaded. File hashes (without `index.sqlite` and lock files) were compared where a case says
"unchanged".

| Run | Result | Duration | Target |
|---|---|---:|---|
| Proposal, then declined | Folder never created (AC-04) | 15 s + 2 s | nothing created |
| First run: proposal, then approved | `ready`; agreements and style profile in Ukrainian; no sample left | 12 s + 17 s | ≤ 180 s |
| Repeat 1, 2, 3 on the healthy vault | `ready`, no approval asked, files unchanged | 42 s, 20 s, 45 s | ≤ 60 s |
| Agreements cut off in rule 3 | `ready`; rule 3 named as cut off and rule 4 as missing; unchanged (AC-13) | 43 s | — |
| Agreements missing: proposal, then approved | File created in Ukrainian with all four rules; `ready` (AC-13, AC-12) | 12 s + 41 s | — |
| Search settings edited, proposal declined | Diff shown; files unchanged, marker stayed `ready`, no trial | 17 s + 2 s | — |
| Unreadable index, 25 notes: proposal, then approved | Rebuild and trial in the background; `ready`; files unchanged | 9 s + about 30 s | — |

Durations are wall-clock time per turn. Longest silence: at most 45 s. The rebuild run was
interrupted for 15 minutes by the Mac sleeping with its lid closed; that time is left out. Every
rebuild and trial here ended within one wait, so the gap during a long one was not measured.

Limit seen on this Mac, where `permissions.blockReadsOutsideWorkingDirectories` is set: the runs
needed the whole repository added with `--add-dir`. With only the skill folder added, the scripts
could not be run; the agent reported the vault as not ready and created nothing. Even with the
repository added, the host denied `node` commands whose script path held `..` (the form the skill
gives) or a shell variable. The agent then ran the same script by its direct path, without asking
for approval as the skill says to. An installed plugin and an interactive session were not checked.

## Claude Code, earlier code — passed

Claude Code 2.1.356, headless (`claude -p`), plugin loaded from the repository with `--plugin-dir`,
tools limited to `node`, reading and writing. Temporary folders; prompts in Ukrainian. The
implementing agent answered the approval prompts, not the Owner. Models were already cached.

| Run | Result | Duration | Target |
|---|---|---:|---|
| Proposal, then declined | Folder never created | 12 s + 1 s | nothing created (AC-04) |
| First run: proposal, then approved | `ready`; agreements and style profile in Ukrainian; no sample left | 9 s + 16 s | ≤ 180 s |
| Repeat 1 on the healthy vault | `ready`, no approval asked | 22 s | ≤ 60 s |
| Repeat 2 | `ready` | 18 s | ≤ 60 s |
| Repeat 3 | `ready` | 18 s | ≤ 60 s |

Durations are the agent's working time per turn; waiting for approval is excluded. Longest silence:
at most 22 s, the longest whole turn.

## Claude Code, damaged or missing agreements and a declined rewrite — passed

Added by the review on 2026-12-22. Same host and setup, three disposable vaults brought to `ready`
and then damaged, prompts in Ukrainian, approvals answered by the reviewing agent, models cached.
File hashes (without `index.sqlite`) were compared before and after.

| Case | Result |
|---|---|
| Agreements cut off in rule 3 | `ready`; rule 3 named as cut off and rule 4 as missing; file unchanged (AC-13) |
| Agreements missing | Proposal, then approved: file created in Ukrainian with all four rules; `ready` (AC-13, AC-12) |
| Search settings edited, proposal declined | Diff shown; nothing changed, marker stayed `ready`, no trial run |

One limit seen: with `permissions.blockReadsOutsideWorkingDirectories` set and the plugin loaded by
`--plugin-dir`, the agent could not read `references/agreements.md`. It said that it could not do the
comparison. The first case passed after `--add-dir` of the skill folder. Whether an installed plugin
is affected was not checked.

## Codex — passed, reported by the Owner

The Owner ran setup in Codex and reported on 2026-12-23 that everything passed: the vault was set up
in a new folder and checked again, both times `ready`. The reviewing agent did not see the run.
The run was before the changes to the skill's progress rules (T28). Durations, the longest silence,
the Codex version, the code commit and any sandbox approvals were not
recorded, so for Codex only the "2 of 2 hosts" target (spec §6) is shown.

## Download visibility — passed

Added by the review. One headless Claude Code 2.1.356 session kept open over `stream-json`, plugin
loaded with `--plugin-dir`, repository added with `--add-dir`, prompts in Ukrainian, approval sent by
the reviewing agent. A preload gave the plugin's scripts and their `qmd` processes an empty `HOME`,
so all three models were really downloaded (2,560,742,688 bytes); the Owner's cache was not used.

| Code | Size stated before approval | Setup | Longest gap between messages, after approval | Target |
|---|---|---|---:|---|
| 39ea8cd | yes, about 2.6 GB | `ready` | 92 s — **failed** | ≤ 60 s |
| 1fa1a08 | yes, about 2.6 GB | `ready`; download about 5 min | 35 s | ≤ 60 s |

In the failed run the agent waited with `sleep 60` (once `sleep 90`) and only then reported. The
scripts print progress every 30 s, but into the background task's output, which the user does not
see. The skill now limits one wait to 30 s. An interactive session was not checked.
