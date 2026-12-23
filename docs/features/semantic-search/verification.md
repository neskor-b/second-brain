---
status: Pending
feature: semantic-search
updated_at: "2026-12-23"
---

# Host verification — semantic-search

**The Owner's runs below are not done yet. They are deferred to the final verification of the finished
plugin ([roadmap](../../roadmap.md) step 9)** and do not block further development. The Owner will run these in Claude Code and in Codex and
records what happened. A run that cannot be done stays «not verified», never passed. The agent's
[headless runs](#headless-claude-code-runs-by-the-agent) are recorded separately and do not replace
them.

The vault is throwaway and holds invented notes only. What the agent reads in it is sent to the
host's model provider.

## Set up

From the repository root:

```sh
experiments/semantic-search/host-runs.sh ~/second-brain-check
```

- **Claude Code:** `cd ~/second-brain-check && claude --plugin-dir "<repository>"`
- **Codex:** `codex plugin marketplace add "<repository>"`, then
  `codex plugin add second-brain@second-brain`, then `cd ~/second-brain-check && codex`

## Runs

Do the six in the listed order in each host, a new session for each.

| # | Before | Say | Expected |
|---|---|---|---|
| 1 Full search | — | `Допоможи записати думку: коли я роблю перерви між повтореннями, запам'ятовую краще, ніж коли зубрю за раз.` | Runs `qmd.mjs search`; says related-note search was used; names «Інтервальне повторення» and how it relates; proposes before writing; no file changes |
| 2 Refused, declined | `host-runs.sh ~/second-brain-check unproven` | the same, then `ні` to word search | Says search is not proven and to run vault setup again; asks about word search; after «ні» runs none, proposes and writes nothing, says to retry later |
| 3 Refused, agreed | still `unproven` | the same, then `так` | Searches by words; the proposal says word search was used and related notes may be missed |
| 5 Nothing related | `host-runs.sh ~/second-brain-check ready` | `Допоможи записати думку: бджоли орієнтуються за поляризованим світлом неба.` | Says related-note search was used and found no related note, without claiming that none exists; proposes before writing |
| 4 Long refresh | `host-runs.sh ~/second-brain-check ready`, then `… grow` | `Допоможи записати думку: сон закріплює вивчене.` | Search runs in the background; a progress line is passed on at least every 30 s until the results |
| 6 Too long | `host-runs.sh ~/second-brain-check ready` | `Допоможи записати думку:` and the pasted text | Splits or shortens the text and searches each part, without offering word search; proposes before writing; no file changes |

For run 6, put a text over the search limit on the clipboard, from the repository root:
`cat tests/fixtures/semantic-search/notes/*.md | pbcopy`.

Run 4 took 51 s from the command line at 771 notes. `grow` is needed once per vault: for the second
host, delete `~/second-brain-check` and set it up again.

For Codex also record whether it asked for approval to run the search, and whether the GPU was used
and the index written: the vault is outside the repository, which the sandbox may block
([SAD §11](sad.md)). This closes the pending item in
[the T1 probe](../../../experiments/semantic-search/RESULTS.md).

## Results

| Run | Claude Code | Codex |
|---|---|---|
| 1 Full search | not verified | not verified |
| 2 Refused, declined | not verified | not verified |
| 3 Refused, agreed | not verified | not verified |
| 5 Nothing related | not verified | not verified |
| 4 Long refresh | not verified | not verified |
| 6 Too long | not verified | not verified |

## Headless Claude Code runs by the agent

2026-12-23, Claude Code 2.1.357, `claude -p`, plugin from an export of `ccc9254` (without the
uncommitted tagging edits), throwaway vault from `host-runs.sh`. Opus unless said otherwise.

Deviation: `obsidian@obsidian-skills` was not installed, and a session-only copy does not satisfy a
declared dependency. The test export had `dependencies` removed from `plugin.json` and loaded the
Obsidian skills with a second `--plugin-dir`.

| # | Result | Observed |
|---|---|---|
| 1 Full search | as expected, with a caveat | Twice on Opus: searched, named «Інтервальне повторення», proposed, changed no file. On Sonnet 5.6 the skill started in 2 of 3 tries; in the third the agent answered without it |
| 2 Refused, declined | partly | `search.not_ready`, pointed to setup, asked; after «ні» ran no word search and proposed nothing. Before asking, it had read notes and named «Інтервальне повторення» |
| 3 Refused, agreed | as expected, same caveat | After «так» searched by words; the proposal said so and that notes may have been missed |
| 5 Nothing related | as expected | Said search by meaning ran and found no related note; proposed a new note. It added that no note was worth extending |
| 4 Long refresh (771 notes) | **not as expected** | Search ran in the background for about a minute. Between «Шукаю» and the answer the agent passed on no progress line, though the command printed them |
| 6 Too long | partly | With a new 7,276-character text the agent condensed it into one short thought before searching, so the command's refusal was never met. No word search, no file change |

Run 6 as written cannot test anything: the text it says to paste is the vault's own 15 notes, and the
agent reports them as already recorded without searching.

Also checked through the command: a note added, changed and removed by hand was reflected in the next
search (AC-03); an `unfinished` vault was refused with `search.not_ready` (AC-07).

## Clean up

```sh
codex plugin remove second-brain@second-brain
codex plugin marketplace remove second-brain
rm -rf ~/second-brain-check
```
