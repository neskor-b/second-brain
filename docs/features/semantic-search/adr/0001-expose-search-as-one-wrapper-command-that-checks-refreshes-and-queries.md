---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-23"
feature_size: "S"
ticket: ""
---

# 0001 — Expose search as one wrapper command that checks, refreshes and queries

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

The `zettelkasten` skill must search for related notes before every proposal. Each search needs the vault checked, the index refreshed and then the query run. The thought being searched is free text in the Owner's words, which may contain quotes, backticks, `$()` or line breaks.

## Decision drivers

- The index is refreshed before every search, so hand edits are found (spec §5 AC-03, Owner decision 2026-12-23).
- A weaker or unsafe search must not happen by skipping a step (spec §2, §6.1).
- Roadmap step 5 (link command) reuses the same search.

## Considered options

1. **One command, text on stdin** — `qmd.mjs search <vault>` checks, refreshes and queries; the thought is read from standard input.
2. **Separate `refresh` and `search` commands, text on stdin** — the skill chains them.

## Decision outcome

**Chosen:** Option 1. The order of checks, refresh and query becomes code that tests can verify, instead of an instruction the agent may skip. Text on stdin, sent through a quoted heredoc, is never interpreted by the shell.

**Amended 2026-12-23 (Owner), after review:** the wrapper sends the one plain line twice, as a
`lex:` and a `vec:` line, so QMD searches by keywords and by meaning, reranks, and expands nothing.
Expansion is a sampled step that took from 2 to 7 s and pushed p95 past the 10 s target; without it
retrieval on the test set was no worse ([measurements](../../../../experiments/semantic-search/LATENCY.md)).
An unmatched double quote is dropped, since QMD rejects it.

**Amended 2026-12-23, after the second review:** QMD requires every word of a `lex:` line in a
matching note, so a sentence-length thought gets no keyword hit (none of the 30 test queries did).
Ranking then rests on meaning and the reranker; keywords help short texts such as a name or an
identifier. Exact names and identifiers are checked at the final real-vault test.

## Consequences

**Positive**
- Every search sees the current vault and passes the same checks, in both hosts and in later commands.
- Any text the Owner writes reaches the search unchanged by the shell.

**Negative**
- Several thoughts in one proposal repeat the checks and the refresh (about 0.2 s per unchanged refresh at 200 notes, measured 2026-12-23).
- The wrapper must turn the text into one plain line: QMD reads line breaks and leading `lex:`, `vec:`, `hyde:`, `intent:` as its query language, and a `lex:` prefix silently switches vector search off.

**Neutral**
- A batch mode can be added later without changing the one-thought call.

## Links

- Spec: [[../spec.md]] §5 AC-03, AC-10
- SAD: [[../sad.md]] §4
- Related ADR: [[0002-require-evidence-that-every-part-of-the-search-ran]]; repository `docs/adr/0003`
