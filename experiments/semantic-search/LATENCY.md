# Search timings at 200 notes

semantic-search T8, run 2026-12-23: Apple M3 Pro, 36 GB, macOS 26.7.3, qmd 2.9.0, Node 24.18.0.
Reproduce with `node latency.mjs <empty-work-dir>`. Notes are built from the paragraphs of the
retrieval test set, three per note. The first index of all 200 notes took 12.4 s.

| What | Target (spec §6) | Run 1 | Run 2 | Result |
|---|---|---|---|---|
| Refresh, nothing changed (worst of 5) | ≤ 1 s | 0.18 s | 0.18 s | met |
| Refresh, one note changed (worst of 5) | ≤ 3 s | 1.06 s | 1.07 s | met |
| Search with a new query, refresh included (p95 of 20) | ≤ 10 s | 12.38 s | 12.32 s | **missed** |

Search runs in seconds, in query order:

- Run 1: 12.19, 6.90, 12.41, 12.38, 7.43, 6.74, 6.53, 6.64, 6.89, 6.59, 6.90, 6.98, 6.59, 6.84,
  6.48, 5.28, 4.85, 12.30, 6.41, 5.90
- Run 2: 5.66, 6.44, 12.39, 6.58, 7.23, 6.41, 6.62, 6.19, 12.32, 6.76, 6.82, 6.85, 12.00, 6.40,
  6.58, 4.68, 11.22, 5.08, 5.79, 6.24

Most searches take 5 to 7 s. In each run three or four of the 20 take 11 to 12 s, not always the same
queries. The cause was not investigated. The target is unchanged.

## Investigation (review finding F6, 2026-12-23)

**Cause:** qmd's query expansion. It is sampled (temperature 0.7, up to 600 tokens, both fixed in
`llm.js`) and usually takes about 2 s, but some runs produce long, repeating output and take about
7.4 s. The same query is fast on one run and slow on the next; embedding (0.6 s) and reranking
(3.6 s) stay the same. A rerun of `latency.mjs` had one slow search of 20 and measured p95 7.30 s,
so whether the target is met depends on how many searches hit a long expansion.

**Without expansion** (the query sent as `lex: <thought>` and `vec: <thought>`):

| What | With expansion | Without |
|---|---|---|
| Reworded, 15 queries: found first / in 3 / in 5 | 8 / 12 / 14 | 11 / 13 / 14 |
| Mixed-language, 15 queries: found first / in 3 / in 5 | 13 / 15 / 15 | 13 / 15 / 15 |
| Mean query time, 15 notes | 4.66 s | 0.84 s |
| Query time at 200 notes, 20 queries, refresh excluded | about 5 to 12 s | 2.8 to 3.3 s |

The reranker still ran and vector scores were present. One run of each on invented notes: it shows
no loss on this set, not on the Owner's notes. Using it would change ADR-0001.

**Owner's decision (2026-12-23):** search without expansion. `latency.mjs` on the changed code:
p95 3.52 s at 200 notes (20 searches between 3.11 and 3.68 s), refresh unchanged. The target is met.
The tables above measure the earlier code.

## Query length (review finding Q3, 2026-12-23)

The p95 of 3.52 s, and the 10 s target it meets, cover short thoughts: the measured queries are at
most 165 characters. Search time grows with the thought. Measured at 200 notes by the
[fourth review](../../docs/features/semantic-search/_review/review-2026-12-23-4.md):

| Thought length | Search time |
|---|---|
| 150 characters | 3.3 to 3.9 s |
| 800 characters | 5.0 to 5.3 s |
| 2,000 characters | 8.4 to 9.1 s |
| 3,000 characters | 11.7 to 12.0 s |

So an accepted thought of about 3,000 characters exceeds 10 s. The limit of 10 s is met up to about
2,000 characters at this vault size.
