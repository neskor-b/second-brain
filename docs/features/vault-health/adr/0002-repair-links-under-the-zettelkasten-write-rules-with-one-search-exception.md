---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
ticket: ""
---

# 0002 — Repair links under the zettelkasten write rules with one search exception

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor (owner) + Claude, during the `design` pass

## Context

The `zettelkasten` skill says to use it before any change to an existing note and to run related-note search before every proposal. The Owner decided that repairing a link adds no thought and needs no search (spec §1, AC-10). Without a written exception the two instructions contradict each other.

## Decision drivers

- Nothing is written without an approved proposal, and changed text is never overwritten (spec §5 AC-10, AC-12).
- Note rules are kept by skill instructions only (zettelkasten-skills ADR-0001), so each rule should be stated once.

## Considered options

1. **Zettelkasten owns the write** — `vault-health` checks and reports; a repair follows the `zettelkasten` rules, which gain one narrow exception.
2. **`vault-health` owns the write** — it states its own proposal, approval and re-read rules; `zettelkasten` only points to it.

## Decision outcome

**Chosen:** Option 1. The write rules stay in one place. The exception reads: a change that only repairs a broken or ambiguous link needs no related-note search. It covers pointing the link at another target and turning it into plain text with the same words. Creating a missing note, or changing any other text, follows every usual rule.

## Consequences

**Positive**
- Approval and the re-read before writing apply to repairs without being copied.

**Negative**
- A shipped skill changes, and it may conflict with parallel work on that file.
- The `vault-health` skill depends on the `zettelkasten` skill for any repair.

**Neutral**
- A later command that writes links can rely on the same rules.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list]]
