# Verification — vault-setup (T12)

Run 2026-12-22 on the Owner's Mac. **Status: incomplete — the Codex run and the download visibility
check were not done.**

## Claude Code — passed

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
