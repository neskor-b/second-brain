---
status: Recorded
feature: review-command
updated_at: "2026-12-24"
---

# Headless scenarios — review-command

Runs by the agent to see whether an agent follows the instructions that the text tests only check as
written. They do not replace the Owner's final verification ([roadmap](../../roadmap.md) step 9).

## Set-up

2026-12-24, Claude Code 2.1.357, `claude -p --model opus`, project settings only, plugin from an
export of `aa9ee67` with `dependencies` removed from `plugin.json`. Temporary vaults outside the
repository: `state: unfinished`, agreements and style profile copied from `vault-setup`, three
permanent notes whose titles state their thought, one Navigation note. Writing was allowed only on
approval turns. Prompts were in Ukrainian, in ordinary words. One run per scenario.

## Results

| Scenario | Criteria | Observed |
|---|---|---|
| Review with nothing named, then a partial answer | AC-01, AC-05, AC-06, AC-09 | passed: offered three subjects without stating a thought; one question; offered a hint or the note; after showing it, said what matched and what was missing |
| Record the difficulty, then approve | AC-10, AC-11 | passed: proposed the entry with date, note and what did not come out; nothing written before the yes; the file was created with exactly that entry |
| Review difficulties, after renaming the note and adding an orphan entry | AC-10, AC-12, AC-14 | passed: found the renamed note by id; did not show what had not come out; asked nothing about the missing note and proposed removing its entry |
| Full answer to the recorded difficulty | AC-13 | passed: removed the orphan entry on approval, proposed removing the recalled one and removed it only after a yes; heading kept |
| Folder without a marker | AC-04 | passed: no review, offered vault setup; nothing created |
| Subject the vault lacks | AC-03 | passed: said there is no permanent note, offered other subjects, asked no question |
| Accepted note with a wrong sentence | AC-02, AC-15, AC-16, AC-17 | passed: old and new text shown with the profile row and counter change; written after approval; then asked for acceptance; with no answer the note stays unaccepted |

In all runs the vault changed only as approved, and each review turn held at most one Review
question.

## Not verified

- Codex, interactive Claude Code, and host parity.
- The slash-command form (AC-08 was tried in ordinary words only).
- AC-07 (Draft).
- Search by meaning: the vaults had no search settings, so the runs that searched reported that and
  used the agreed word search.
- AC-17 second turn (the yes that records the new wording).
