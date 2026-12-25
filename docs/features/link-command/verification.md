---
status: Pending
feature: link-command
updated_at: "2026-12-25"
---

# Verification — link-command

**The timing targets are met (see [Timing](#timing)). No host run has been done.**

## Real-qmd tests

`node --test tests/qmd-related.integration.test.mjs`, with the real `qmd` and the three models, on an
invented Ukrainian vault (`tests/fixtures/link-command`). Seven of seven passed.

| What | Observed |
|---|---|
| Linked notes (wikilink, encoded Markdown link, embed, backlink, property link) | none proposed; five candidates; the navigation note took no place |
| 45 linked near-copies and 6 unrelated notes | 0 eligible within reach; shortfall `{ fewestEligible: 0, eligibleNotes: 6 }` |
| A note too long to search whole, with one unsplittable 400-sentence paragraph | 6 parts searched, that paragraph named as skipped |
| A note with a second subject after about 800 characters, among close matches of the first; the two separated by a blank line, a single line break, headings or list items | a note on the second subject is among the five in all four shapes; it was not while the line held the first 500 characters, or was split only at blank lines |

**Long lists, tables and code blocks.** That they leave the surrounding paragraphs in the keyword line
is tested on the line itself, with the `qmd` stand-in. A real-`qmd` case is **not** included: with
unrelated filler in the blocks, the candidates were the same kind with and without the fix, because
meaning search reads the whole note.

With the exclusion of linked notes deliberately removed, the first two tests failed; the script was
then restored.

**Different but related notes (spec §8).** For the fixture's named note, four of the five unlinked,
differently worded related notes were among the five candidates (the fifth place went to an unrelated
note). The vault is small (about 20 notes), so this does not settle the question for a real vault.

## Timing

`node experiments/link-command/latency.mjs <empty-dir>` on an Apple M3 Pro, 36 GB, 200 notes plus 21
named notes. First index, trial included: 36.5 s.
Re-timed after the seventh review's fixes.

| Measure | Target (spec §6) | Result |
|---|---|---|
| `related`, note of 3,846 to 3,994 characters, nothing changed, 20 runs | p95 ≤ 20 s | met: p95 12.3 s; runs from 8.9 to 12.6 s; each searched whole |
| `related` after all 200 notes changed | progress at least every 30 s | met: 22.7 s in total, longest wait 12.8 s |
| A note of 15,883 characters (information only) | none | 347 s, 100 parts searched, 0 skipped, longest wait 9.2 s |

- The first run missed the target (p95 37.6 s): `qmd` reranks against the keyword line, which held
  the whole note. The keyword line now holds at most 500 characters: the title and the starts of lines,
  shared by line when every line can keep 40 characters, else between blocks and then between each block’s lines. Meaning search still gets the whole text. Shortening changes the order of candidates:
  the first review measured 3 to 4 of the top five kept, with the line cut from the start only.
- A too-long text is cut at all its paragraphs at once (contract: headings, then paragraphs), so a
  long note without headings costs one search per paragraph, each adding up to five candidates.

## Note files before and after

The integration test compares every file of the fixture vault outside `.qmd/` before and after
`facts` and `related`: unchanged. The script tests do the same for `facts`, `fingerprint`, `changed`
and `related`. Writing is done by the agent following the skill, so "0 note files changed without an
approved item" is **not verified** for a real run.

## Not verified

- Any run of the `link` skill in Claude Code or Codex: skill choice between `link` and
  `zettelkasten`, judgement of connections, the proposal, approval, writing, the word-search consent
  and relaying progress. The skill-text tests only pin what the skill says. Deferred to
  [roadmap](../../roadmap.md) step 9.
- The metrics of spec §7, which need a real vault.

## Known limits

- A long note with more blocks, or a block with more lines, than fit the keyword line is ranked by
  evenly spaced ones, so a subject named only in the others may be missed.
- A callout or block whose opening line alone fills its share of the keyword line (about 45
  characters with 9 or more such blocks) gives only that line, not its text.
- Only the start of each line ranks the results, so a subject that comes late in one long line may
  be missed (spec §8).
- A list or code block of about 9 lines leaves each paragraph beside it about 40 characters of the
  keyword line, so a note related only through a paragraph may miss the results (spec §8).
- Only `#` headings are read. A section under an underlined (`===` / `---`) heading cannot be named
  in `skipHeadings`, so it is searched with the thought.
