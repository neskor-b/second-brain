# Verification — vault-setup (T12)

Run 2026-12-22 on the Owner's Mac. **Status: incomplete — the Codex run and the download visibility
check were not done.**

## Claude Code, repeated on the current code — passed

Added by the round-4 review on 2026-12-22, code at 39ea8cd. Claude Code 2.1.356, headless
(`claude -p`), plugin loaded with `--plugin-dir`, user MCP servers off, tools limited to `node`,
reading and writing. Disposable folders; prompts in Ukrainian; the reviewing agent answered the
approval prompts, not the Owner. Models were already in the Owner's cache (the plugin ignores
`XDG_CACHE_HOME`), so nothing was downloaded. File hashes (without `index.sqlite` and lock files) were compared where a case says
"unchanged".

| Run | Result | Duration | Target |
|---|---|---:|---|
| Proposal, then declined | Folder never created (AC-04) | 16 s + 1 s | nothing created |
| First run: proposal, then approved | `ready`; agreements and style profile in Ukrainian; no sample left | 11 s + 16 s | ≤ 180 s |
| Repeat 1, 2, 3 on the healthy vault | `ready`, no approval asked, files unchanged | 21 s, 20 s, 19 s | ≤ 60 s |
| Agreements cut off in rule 3 | `ready`; rule 3 named as cut off and rule 4 as missing; unchanged (AC-13) | 21 s | — |
| Agreements missing: proposal, then approved | File created in Ukrainian with all four rules; `ready` (AC-13, AC-12) | 13 s + 14 s | — |
| Search settings edited, proposal declined | Diff shown; files unchanged, marker stayed `ready`, no trial | 16 s + 3 s | — |

Longest silence: at most 21 s, the longest whole turn.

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

## Codex — not run

Claude Code's auto mode blocked the Codex probe in T1, and no Codex run was attempted afterwards.
The target "setup passes in 2 of 2 hosts" (spec §6) is **not met** yet, and the sandbox risk in
`sad.md` §11 is open.

To run it: install the plugin in Codex from this repository, ask it to set up a vault in a new
temporary folder, approve, then ask it to check the same vault. Note any step the sandbox blocks,
both durations and the longest silence.

## Download visibility — not measured

No host run downloaded anything. The scripts print a progress or waiting line at once and then every
30 s (tested with a stand-in `qmd`), and the download size is stated in the proposal. The check of
spec §6 with an empty model cache (about 2.6 GB, about 11 min at the observed 4 MB/s) is still open.
