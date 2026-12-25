---
status: Recorded
feature: vault-health
updated_at: "2026-12-24"
---

# Verification — vault-health

Ship run by the agent at `f2452a1` (the branch with `master` merged in). It does not replace the
Owner's final verification ([roadmap](../../roadmap.md) step 9).

## Gate

`npm run check`: validate passed (one advisory about a README install line), 308 tests, 308 passed,
0 skipped, Biome clean.

## Script on temporary vaults

`node scripts/health.mjs`, Node 24.18.0.

| Criterion | Observed |
|---|---|
| AC-01 | A missing note, linked twice, was one group with both links; a missing attachment and a link leaving the vault were reported |
| AC-02 | `[[Target#No such heading]]` was reported as a missing place in an existing note |
| AC-03 | `[[Plan]]` was ambiguous, with `notes/Plan.md` and `sources/Plan.md` |
| AC-04, AC-05 | Lone notes were orphans, one marked as draft; a note with only a self-link and a broken link was an orphan |
| AC-06 | An unreadable file and a symlinked folder were named; `complete` was `false` |
| AC-07 | Display text, heading and block links, an attachment, an embed, a case difference, code and math raised nothing |
| AC-08 | A link by alias was broken and named the note that carries the alias |
| AC-09 | A two-note vault was `healthy` with 2 notes checked |
| AC-13 | Names, sizes, times, modes and content hashes were the same after the check |
| AC-14 | A folder without a marker gave `vault.not_vault`, exit 1 |
| AC-15 | The vaults were `unfinished`; the check ran in full |
| Duration | 1,000 short generated notes: about 0.07 s for one page; the report had 8 pages |

## Headless skill runs

Claude Code 2.1.357, `claude -p --model opus`, project settings only, plugin from an export of
`f2452a1` without `dependencies`, temporary vault with the default agreements and style profile. The
runs could read, edit and run `node`.

| Criterion | Claude Code | Observed | Codex |
|---|---|---|---|
| Report (AC-01, AC-04, AC-08) | passed | Both broken links, the alias holder and the orphan note; no file changed | not verified |
| AC-10 | passed | Showed the line, its replacement and the alias as the reason; wrote only after a yes; checked again | not verified |
| AC-11 | passed | Said the target was unclear, showed the candidates and asked; no file changed | not verified |
| AC-12 | passed | The line was edited by hand before the yes; nothing was written and it proposed again | not verified |
| AC-16 | passed | Said the note may stay isolated and proposed nothing | not verified |
| AC-14 | passed | Refused and offered `vault-setup`; the folder stayed empty | not verified |

One run of each. An earlier pass of the same repair steps gave the same outcomes but is not counted:
a mistake in the run helper left the plugin unloaded after its first turn.

## Not verified

- Codex.
- Comparison with the Obsidian app, including spec §8 question 1 (punctuation in heading links).
- A real vault, and a timed run on notes of real size beyond the test suite's own.
- The `master` merge conflict resolutions (README, roadmap, skill tests) were not independently
  reviewed.
