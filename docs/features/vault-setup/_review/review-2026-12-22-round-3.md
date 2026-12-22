# Review — vault-setup, 2026-12-22, round 3

**Gate: CHANGES REQUESTED**

## Scope

`git diff master..HEAD` on `feature/vault-setup` at e964dcb (29 commits, 64 files, +3252 / −107),
with attention to the fixes since [round 2](review-2026-12-22-round-2.md) (6b84098..HEAD, 17 files,
+398 / −40). Reviewer: `sdd:reviewer` (clean context, opus). `npm run check`: 86 pass, 0 skipped,
lint clean.

US-01..US-06 and AC-01..AC-13 were traced end to end. AC-02 is partial (finding 1), so US-02 is too;
the others are met, AC-04, AC-12 and AC-13 by by-hand runs that predate the last skill change
(finding 2).

Round-2 findings: 1–3, 5–7 and 9 fixed; 4 still open; 8 deferred to spec §8. The reviewer did not run
a real `qmd pull`, so the fix for 3 is checked by source reading and the stand-in.

## Findings

| # | Stage | Finding | Where | AC | Verdict |
|---|---|---|---|---|---|
| 1 | 1 | A reranker that fails to run is skipped by `qmd`, which exits 0, so the trial reports `ready` (reproduced with the real `qmd`) | `scripts/qmd.mjs:106-109` | AC-02 | Fix now |
| 2 | 1 | By-hand and timed runs predate the changed skill and scripts; the Codex and empty-cache download runs were never done (round-2 finding 4) | `verification.md:3-4,39-55` | AC-04, AC-12, AC-13 | Fix now — all runs before ship |
| 3 | 2 | A stop signal during `download` is ignored if the current model file is already there; the next models still download and the command exits 0 | `scripts/qmd.mjs:53-60` | AC-08 | Fix now |
| 4 | 2 | A `QMD Warning:` line is reported as the failure reason in place of the cause | `scripts/lib/qmd-process.mjs:70-75` | AC-08, AC-02 | Fix now |
| 5 | 2 | `check` passes a `qmd` whose native database module cannot load; the trial fails only after the download | `scripts/qmd.mjs:22-29` | AC-09 | Defer — spec §8 |

## Follow-up work

- **Code, with tests (`/sdd:implement vault-setup`):**
  - 1 — `Reranker unavailable` on stderr fails the trial with `trial.search_failed`; the stand-in gets
    a failing-reranker case.
  - 3 — an interrupted pull ends `download` at once, whether or not the file exists.
  - 4 — `QMD Warning:` lines are noise; the stand-in prints one before its error.
- **Owner, before ship:** 2 — after the code fixes, repeat the Claude Code by-hand and timed runs,
  and do the Codex run and the empty-cache download run; record them in `verification.md`.
