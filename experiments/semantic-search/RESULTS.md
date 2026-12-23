# What qmd 2.9.0 reports for a full and a weakened search

Probe for semantic-search T1, run 2026-12-23 with qmd 2.9.0 (`aa247d0`), Node 24.18.0, macOS, the
three models cached. Reproduce with `./probe.sh <empty-work-dir>`: throwaway vaults, an isolated
`HOME`, the plugin's generated settings.

## Vaults

- **empty** — no notes.
- **full** — 30 short notes about sleep and memory, one note that holds every word of a query inside
  a text about plumbing, `Форма податкова zqxv4471.md`, a 0-byte note and a 42 608-character note.
- **broken** — one note; the embedding model in the settings is a file that cannot be loaded.

## `query --json --explain`

`qmd query --json --explain -n 5 -c vault 'how deep sleep helps memory'` on **full**, first result
(`explain.rrf` left out):

```json
{
  "docid": "#559605",
  "score": 0.75,
  "file": "qmd://vault/notes/plumbing.md",
  "line": 3,
  "title": "Plumbing invoice",
  "snippet": "@@ -2,3 @@ (1 before, 0 after)\n\nThe plumber asked how deep the drain goes. …",
  "explain": {
    "ftsScores": [0.9046296851285996],
    "vectorScores": [],
    "rerankScore": 0.006047221831977367,
    "blendedScore": 0.7515118054579943
  }
}
```

- `file` is `qmd://vault/<path>`; spaces and Cyrillic are literal, not percent-encoded
  (`qmd://vault/notes/Форма податкова zqxv4471.md`).
- `snippet` starts with a diff-style header line, `@@ -a,b @@ (n before, m after)`.
- `vectorScores` and `ftsScores` are arrays, one entry per ranked list the note appeared in.

## Can a returned note have an empty `vectorScores`?

**Yes.** In the run above the plumbing note came **first** with no vector score, next to 20 notes
that had one (`21 results, 1 without a vector score`, same query with `-n 50`). Hybrid search takes
20 vector candidates per list, so a keyword match outside them has no vector score. Its reranker
score was 0.006: low, but above zero.

So ADR-0002's «returned notes show vector and reranker scores» would refuse a full search.

**Owner's decision (2026-12-23):** at least one result has a vector score, and every result has a
reranker score above zero. ADR-0002, SAD §8 and `contracts/cli.md` are amended.

## The index

`SELECT` over `documents`, `content` and `content_vectors` on **full**:

| path | active | chars | vectors | seq | total_chunks |
|---|---|---|---|---|---|
| `notes/long.md` | 1 | 42608 | 19 | 0–18 | 19 |
| `notes/plumbing.md` | 1 | 198 | 1 | 0 | 1 |
| `notes/sleep-01.md` | 1 | 147 | 1 | 0 | 1 |
| `notes/Форма податкова zqxv4471.md` | 1 | 86 | 1 | 0 | 1 |

- The 0-byte note has **no** `documents` row: 33 of the 34 files were indexed.
- `content_vectors.model` is the full `hf:…` URI of the embedding model.
- A fully embedded document has `total_chunks` rows, `seq` from 0.

## Failures

| What | Command | Exit | Output |
|---|---|---|---|
| Embedding model cannot load | `update` | 0 | `Indexed: 1 new, …`; no warning |
| | `embed` | 1 | stderr `Cannot read properties of undefined (reading 'architecture')` |
| | `query --json --explain` | **0** | results from keywords only, `vectorScores: []`, `rerankScore` 0.875; stderr `Warning: 1 documents (100%) need embeddings. Run 'qmd embed' for better results.` |
| Empty index | `update` | 0 | `Indexed: 0 new, 0 updated, 0 unchanged, 0 removed` |
| | `embed` | 0 | `✓ All content hashes already have embeddings.` |
| | `query --json --explain` | 0 | stdout `[]`; stderr the expansion progress only |

`update` also prints `Run 'qmd embed' to update embeddings (N unique hashes need vectors)` right
after a complete `embed` (vault **full**, nothing changed). That line is not a failure signal.

### Not observed on this machine

Recorded from the source of the installed qmd (`dist/`):

| Signal | Source | Effect |
|---|---|---|
| A chunk fails to embed: `⚠ N chunks still failed after retries` on stdout, `embed` still succeeds | `cli/qmd.js` ≈2245 | only the vector coverage check catches it |
| Another process holds the embed lock: `embed` prints a message on stdout and succeeds | `cli/qmd.js` ≈2258 | same |
| `Reranker unavailable — skipping reranking (…)` on stderr; scores are zero, or 0.5 for every result when there is no memory to rank | `llm.js:1263` | message and reranker-score checks |
| `Structured query expansion failed:` on stderr; search goes on with the original text | `llm.js:1597` | message check only |

## Codex sandbox

**Pending.** No `qmd query` has yet been run from a Codex session on a vault outside the working
folder, so GPU use and index writes there are unproven. T9 closes it.
