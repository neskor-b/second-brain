# Review — vault-setup, 2026-12-22, round 2

**Gate: CHANGES REQUESTED**

## Scope

`git diff master..HEAD` on `feature/vault-setup` at 6cf919c, with attention to the fixes since
[round 1](review-2026-12-22.md) (3c46b39..HEAD). Reviewer: `sdd:reviewer` (clean context, opus).
`npm run check`: 81 pass, 0 skipped, lint clean.

US-01..US-06 and AC-01..AC-13 were traced end to end. AC-08 is partial (finding 1); the others are
met, AC-04, AC-12 and AC-13 by by-hand runs that predate the last skill change (finding 4).

Round-1 findings: 1, 5–13 fixed; 2 not fixed against the real `qmd`; 3 still open; 4 recorded.

## Findings

| # | Stage | Finding | Where | AC | Verdict |
|---|---|---|---|---|---|
| 1 | 1 | With the real `qmd`, the reported failure reason is its last line (`Node.js v…`, a `qmd doctor` hint), not the cause; the stand-ins print one line, so tests pass | `scripts/lib/qmd-process.mjs:135` | AC-08, AC-02 | Fix now |
| 2 | 2 | No test pins the "keep cached models" fix: restoring the original defect leaves the download tests green | `tests/qmd-download-rebuild.test.mjs:73-88` | AC-08, AC-04 | Fix now |
| 3 | 2 | The pull settings name one model in all three roles, so `qmd` can delete and refetch the model it has just downloaded | `scripts/lib/search-settings.mjs:49-54` | AC-08, AC-04 | Fix now |
| 4 | 1 | By-hand and timed runs predate the changed skill and scripts; the test plan asks for them again | `verification.md:8-37` | AC-04, AC-12, AC-13 | Fix now — all runs before ship |
| 5 | 2 | The link refusal used by `download`, `rebuild` and `trial` is untested; removing it keeps the tests green | `scripts/lib/qmd-process.mjs:32-33` | spec §6.1 | Fix now |
| 6 | 2 | README has a broken sentence, says the only skill is a placeholder and requires Node >= 22 | `README.md:3-12` | — | Fix now |
| 7 | 2 | A closed output pipe crashes the trial and leaves the sample in `notes/` (the next run removes it) | `scripts/lib/qmd-process.mjs:101` | AC-08 | Fix now |
| 8 | 2 | Stopping fails when `qmd` is a launcher with a child process (bun install; not the recommended npm one) | `scripts/lib/qmd-process.mjs:124-133` | AC-08 | Defer — spec §8 |
| 9 | 2 | An installed but broken `qmd` gives a raw error instead of a missing prerequisite with `howToGet` | `scripts/qmd.mjs:21-29` | AC-09 | Fix now |

Also noted by the reviewer: with no network at all, a real `qmd pull` had not failed after 9 minutes.

## Follow-up work

- **Code, with tests (`/sdd:implement vault-setup`):**
  - 1 — report the meaningful error line (strip control codes, prefer `…Error: …`, skip stack
    frames, `Node.js v…` and the doctor hint); the stand-in prints multi-line stderr.
  - 2 — a test that fails if the pull can see cached models.
  - 3 — the other two roles of the pull settings must not name the model being downloaded; bring
    `contracts/cli.md` in line.
  - 5 — link cases for `download`, `rebuild` and `trial`.
  - 7 — a closed progress pipe still cleans up the sample.
  - 9 — a broken `qmd` is listed as a missing prerequisite with `howToGet`.
- **Text:** 6 in `README.md`.
- **Owner, before ship:** 4 — after the code fixes, repeat the Claude Code by-hand and timed runs,
  and do the Codex run and the empty-cache download run; record them in `verification.md`.
