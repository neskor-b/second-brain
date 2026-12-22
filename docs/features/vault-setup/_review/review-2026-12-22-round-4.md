# Review — vault-setup, 2026-12-22, round 4

**Gate: CHANGES REQUESTED**

## Scope

`git diff master..HEAD` on `feature/vault-setup` at 39ea8cd (34 commits, 68 files, +3440 / −107),
with attention to the fixes since [round 3](review-2026-12-22-round-3.md) (96c713c..HEAD, 11 files,
+155 / −5). Reviewer: `sdd:reviewer` (clean context, opus). `npm run check`: 87 pass, 0 skipped,
lint clean.

US-01..US-06 and AC-01..AC-13 were traced end to end. No AC is missing code; AC-02 is now met. The
by-hand evidence for AC-04, AC-12 and AC-13 is out of date (finding 1). AC-07's clause on other
actions waits for roadmap step 4, as the spec says.

Round-3 findings: 1, 3 and 4 fixed; 2 still open (finding 1 here); 5 deferred to spec §8. The fixes
for 1 and 4 were reproduced with the real `qmd` 2.9.0; the fix for 3 is checked with the stand-in and
by source reading. No real `qmd pull` and no agent-host run was done.

## Findings

| # | Stage | Finding | Where | AC | Verdict |
|---|---|---|---|---|---|
| 1 | 1 | The by-hand and timed Claude Code runs predate the last skill and script changes; the Codex and empty-cache download runs were never done (round-3 finding 2) | `verification.md:3-4,39-55` | AC-04, AC-12, AC-13 | Fix now — Claude Code runs repeated at once; Codex and download runs before ship |
| 2 | 1 | With an empty model cache the user gets no message for up to 92 s during setup; the skill allows a wait of a whole minute before reporting | `skills/vault-setup/SKILL.md:81-82` | spec §6 Visibility | Fixed in 1fa1a08 (T27) — longest gap 35 s in a repeated run |

## Runs repeated during this review

The Claude Code by-hand and timed runs were repeated and all passed. The first empty-cache download
run failed on the longest gap (finding 2); after the fix it passed, and the by-hand and timed runs
were repeated once more on 1fa1a08. See [verification.md](../verification.md). Of finding 1, only the
Codex run is still open. The fix for finding 2 changes skill text only and has had no independent
review.

Seen in those runs, not triaged as a finding: with `permissions.blockReadsOutsideWorkingDirectories`
set, the host denies the script path form that `SKILL.md` gives (`<skill-folder>/../../scripts/`),
and the agent runs the direct path instead of asking for approval. Only headless `--plugin-dir` runs
were checked.

## Follow-up work

- **Before ship:** one Codex run, recorded in `verification.md`; then T1 and T12 can leave
  `blocked`.
