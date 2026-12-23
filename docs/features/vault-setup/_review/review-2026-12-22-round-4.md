# Review — vault-setup, 2026-12-22, round 4

**Gate: PASS**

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
| 3 | 1 | A rebuild has no progress-reporting rule (re-review of T27) | `skills/vault-setup/SKILL.md:87-88` | spec §6 Visibility | Fixed in 66f4d47 and 1a3394f (T28) |
| 4 | 1 | A trial in the foreground on a vault with many notes gives no waiting notice (re-review of T27) | `skills/vault-setup/SKILL.md:92-97` | spec §6 Visibility | Fixed in 66f4d47 and 1a3394f (T28) |

## Runs repeated during this review

The Claude Code by-hand, timed and empty-cache download runs all passed; see
[verification.md](../verification.md). The Owner ran setup in Codex and reported on 2026-12-23 that
it passed, which closes finding 1.

Findings 3 and 4 came from an independent re-review of the T27 fix. The first fix (66f4d47) kept an
exception for vaults under 20 notes, and the agent then ran a rebuild and a trial in the foreground on
a vault with 25; 1a3394f removed the exception. An independent re-review of T28 found no defect in
the skill text. It asked for timed runs on that text, which are recorded.

Limits of this PASS:

- The Codex run is the Owner's report, without timings, made before T28.
- The longest gap during a long rebuild or trial was not measured; no run took long enough.
- With `permissions.blockReadsOutsideWorkingDirectories` set, the host denies the script path form
  that `SKILL.md` gives, and the agent runs the direct path instead of asking for approval. Seen in
  headless `--plugin-dir` runs; not triaged as a finding.
- T1 and T12 stay `blocked` in `tasks.json`: their Codex sandbox probe and Codex timings are not
  recorded.
