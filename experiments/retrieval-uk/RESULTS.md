# Retrieval experiment — Ukrainian notes in QMD

Run 2026-11-29 for `docs/idea-brief.md` §7 / §8 (blocking question: does QMD retrieve paraphrased
and cross-language related Ukrainian notes well enough?).

**Verdict: PASS.** On the owner's real vault, `qmd query` with **Qwen3-Embedding-0.6B** put a
relevant note in the top-3 for **24/24** queries (default embeddinggemma: 22/24, also a pass).
Recommended configuration: Qwen3-Embedding-0.6B + the default reranker and query expansion,
with `QMD_TRUST_LOCAL_CONFIG=1` (or `qmd trust`) so the model is actually used.

## Setup

- QMD 2.9.0 (`npm install -g @tobilu/qmd`), Node 24, macOS (Apple M3 Pro, 36 GB), Homebrew SQLite.
- Each set has its own isolated project-local index (`.qmd/`, gitignored), collection `notes`.
- Reranker `qwen3-reranker-0.6b` and query expansion `qmd-query-expansion-1.7B` are QMD defaults in
  every run; only the embedding model changes.
- **Pass threshold (owner-fixed before the first run):** a relevant note in the top-3 of
  `qmd query` for ≥ 80 % of queries.
- Every configuration was run twice; ranks were identical both times (deterministic).

Reproduce: set `models.embed` in `<set>/.qmd/index.yml`, then from `<set>/`
`QMD_TRUST_LOCAL_CONFIG=1 qmd embed -f`, then `./run.sh <label> <set>`. Per-query ranks and top-3
are in `<set>/results/*.tsv`.

### Set A — synthetic (`.` : `notes/`, `queries.tsv`)

23 short atomic notes written for the test (incl. 3 near-topic distractors); 15 queries
(8 Ukrainian paraphrases, 7 English cross-language), exactly one expected note each.

### Set B — real vault (`software-vault/`)

The owner's `software-reading-notes/vault` (69 notes, ~39 k words: book chapters, book concepts,
shared concepts, maps, playbooks), indexed read-only — the vault was not modified. 24 queries
(12 Ukrainian paraphrases, 12 English cross-language), each phrased as a new thought one might
be about to write. Because an idea typically lives in a chapter note **and** a concept note,
`expected` lists 1–2 relevant notes (fixed before the run); a hit = any of them.

## Results

| Set | Embedding model | `search` (BM25) top-3 | `vsearch` top-3 | **`query` top-3** | `query` top-1 | `query` MRR |
| --- | --- | --- | --- | --- | --- | --- |
| A synthetic | embeddinggemma-300M | 0/15 | 12/15 | **14/15 (93 %) PASS** | 11/15 | 0.84 |
| A synthetic | Qwen3-Embedding-0.6B | 0/15 | 13/15 | **11/15 (73 %) FAIL** | 9/15 | 0.71 |
| **B real vault** | embeddinggemma-300M | 0/24 | 14/24 | **22/24 (92 %) PASS** | 14/24 | 0.76 |
| **B real vault** | **Qwen3-Embedding-0.6B** | 0/24 | 22/24 | **24/24 (100 %) PASS** | 18/24 | 0.88 |

Set B, per-query `query` rank where the models differ (default → Qwen3): v05 SRP «one group of
people» 9 → 1, v17 pull complexity downwards 6 → 1, v08 / v13 / v24 2 → 1, v14 1 → 2.

Set A misses — default: q09 habit loop (9). Qwen3: q05 (9), q09 (5), q13 (4), q15 (9, lost to the
multitasking distractor); all four Ukrainian paraphrases.

## Findings

1. **Lexical search finds none of the paraphrases (0/39 across both sets).** BM25 itself handles
   Cyrillic (single words match), but it appears to require all terms, so a reworded thought never
   matches. Confirms the stated pain (brief §2).
2. **Ukrainian semantic retrieval works on the real vault with either model.** Qwen3 is the
   stronger choice there: 24/24, 18/24 at rank 1, and its plain `vsearch` alone (22/24) already
   matches default's full hybrid pipeline.
3. **The synthetic set pointed the wrong way.** On tiny 2-sentence notes Qwen3 lost (11/15). Real
   notes are longer and chunked (Qwen3 made 301 chunks vs 196 for embeddinggemma), which is the
   condition that matters for the plugin. Do not tune models on toy corpora.
4. **Ops gotcha — the plugin must handle it:** a non-default model in a local `.qmd/index.yml` is
   **silently ignored** in non-interactive runs (QMD falls back to embeddinggemma) unless
   `qmd trust` was run or `QMD_TRUST_LOCAL_CONFIG=1` is set. Index and query must use the same
   model, or "search before create" quietly degrades.
5. Switching models requires `qmd embed -f` (vectors are not cross-compatible).

## Limits

- Queries were written by Claude, not the owner, with knowledge of the vault — possible bias toward
  phrasing that matches note wording at the concept level (lexical overlap was avoided; BM25 0/24).
- Vault is 69 notes on one domain (software design); neighbour density will grow with the vault.
- Ranking judged only against the listed relevant notes; other genuinely related notes in top-3
  were not credited.
- Two embedding models tried; Qwen3 prompt formatting inside QMD not investigated.
- Query latency was not measured. Embedding the vault took 10 s (embeddinggemma) and 45 s
  (Qwen3). Models on disk ≈ 2.9 GB (`~/.cache/qmd/models/`).
