# Changelog — semantic-search

## semantic-search — related notes are found by meaning before a new one is proposed

**What:** before proposing a note, the `zettelkasten` skill refreshes the search index and searches
the vault by meaning, so a thought worded differently, or with another mix of languages, can still be
found. If that search cannot run, the skill says why and searches by words only if the Owner agrees.

**Why:** word matching misses reworded thoughts, so the vault collects duplicates
([spec](spec.md) §1). Key decisions: one wrapper command checks, refreshes and queries
([ADR-0001](adr/0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries.md));
results are used only with evidence that every part of the search ran
([ADR-0002](adr/0002-require-evidence-that-every-part-of-the-search-ran.md)). Query expansion is off
because it made searches slow ([LATENCY.md](../../../experiments/semantic-search/LATENCY.md)).

**How to use:** in a vault made by `vault-setup`, ask to record a thought. The proposal names the
kind of search used and the related notes. Command and output shapes: [cli.md](contracts/cli.md).

**Operational notes:**
- Requirements: as for vault setup (macOS, Node.js >= 22.13, `qmd` on `PATH`, tried with 2.9.0, the
  search models).
- Migration: none. Feature flag: none.
- Rollback: revert the merge and reinstall the plugin. Search changes no note; its index is derived.

**Acceptance criteria:** the command side of AC-01 to AC-03, AC-05 and AC-07 is covered by tests.
What the agent does with the outcome was tried in headless Claude Code only
([verification](verification.md)).

**Known limits:**
- **AC-10 did not hold in the headless run:** during a search of about a minute the agent passed no
  progress line to the Owner.
- Before the Owner agreed to word search, the agent had already read notes (for style) and named a
  related one from that reading. This bears on AC-04 and AC-06.
- On Sonnet 5.6 the skill did not start in 1 of 3 tries of the same request, so nothing was searched.
- Codex and interactive Claude Code are not verified.
- Latency targets were not measured again for this release.
