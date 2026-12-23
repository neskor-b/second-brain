---
status: Draft
owner: "neskor"
updated_at: "2026-12-23"
depth: "medium"
---

# Idea brief — semantic-search

## 1. Raw idea

> /sdd:interview

The owner invoked the interview with no further text, after roadmap step 4 was proposed as the next
step. The originating words are in the project brief (`docs/idea-brief.md` §1):

> Плагін має використовувати QMD для пошуку нотаток.

## 2. Problem

- **Source-verified:** `skills/zettelkasten/SKILL.md` searches for related notes by words only, so
  a thought phrased differently can be missed. `scripts/qmd.mjs` has no search or refresh command.
- **Measured** (`experiments/retrieval-uk/RESULTS.md`): lexical search found 0 of 39 paraphrased
  queries; `qmd query` with Qwen3 found 24 of 24 in the top 3 on a 69-note vault.
- **Desired outcome** (roadmap step 4): search-before-create finds paraphrased and English-mixed
  related notes on a fresh index.

## 3. Users

- **Owner-reported** (`docs/idea-brief.md` §3): one owner, on macOS, using one vault from Claude
  Code and Codex.

## 4. Why now

Step 2 is committed, so step 4 has both of its prerequisites; step 5 (link command) reuses its
retrieval (`docs/roadmap.md`). No external deadline established.

## 5. Out of scope

- Link, review and vault-health commands: roadmap steps 5–7.
- Testing on a real vault: once, at the end (owner, 2026-12-23).

Constraints: QMD is reached only through `scripts/qmd.mjs` (ADR-0003); no silent fallback.

## 6. Risks

1. **Assumption:** refresh and search stay fast enough with real notes. The measurement used short
   synthetic notes.
2. **Unknown:** retrieval with the owner's own phrasing and on a growing vault (roadmap D4).

| Claim / question | Class | Source / origin | Finding / limit |
| --- | --- | --- | --- |
| Cost of refreshing the index | source-verified | Local timing, 2026-12-23, Apple M3 Pro, QMD 2.9.0, 207 short synthetic notes | Nothing changed ≈ 0.25 s; one changed note ≈ 1.2 s; first index ≈ 7 s |
| Cost of a search | source-verified | Same run | New query ≈ 5.5 s (`qmd query`); repeated query ≈ 1 s; `vsearch` ≈ 1.1 s |

No independent critique: the change is local, reversible and writes only the derived index.

## 7. Recommendation

**Owner-accepted (D3, 2026-12-23):** the index is refreshed before every search, so notes edited by
hand are found too. Rejected: refresh only after the skill writes (misses hand edits); both (small
gain, one more step that can be skipped). Supersedes "refreshed after every write" in roadmap
step 4 and in `docs/architecture-map.md` §Conventions.

**Owner-accepted (search failure, 2026-12-23):** when semantic search cannot run, the skill says
what failed and how to fix it, and searches by words only if the owner agrees; the proposal then
says duplicates may have been missed. Rejected: stop until search works (a failure would block
capturing a thought); fall back with a warning only (easy to overlook).

**Intended result:** search-before-create finds paraphrased related notes, including notes edited
by hand since the last search.

**Outcome: ready-for-specify**

Next action: `/sdd:specify semantic-search`.

## 8. Open questions

| Unknown | Consequence | Blocking? | Verification action | Owner |
| --- | --- | --- | --- | --- |
| Latency with real, longer notes | The guided flow may feel slow | Nonblocking | Time it during the final real-vault test | neskor |
