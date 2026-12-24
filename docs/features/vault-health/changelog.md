# Changelog — vault-health

## vault-health — find broken links and orphan notes, and repair a link with approval

**What:** ask for a health check of the vault and get every broken link, ambiguous link and orphan
note. The report says when something could not be read, and does not call such a vault healthy. A
broken or ambiguous link can then be repaired: you see the exact change first, and nothing is written
without your yes.

**Why:** links are written by name, so a rename, a deletion or a hand edit breaks them silently, and
a note can end up connected to nothing ([spec](spec.md) §1–§2). The check is a read-only script that
resolves links against its own file list
([ADR-0001](adr/0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md));
repairs follow the `zettelkasten` write rules, with one exception: a repair that changes only a link
needs no related-note search
([ADR-0002](adr/0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md)).

**How to use:** say "check my vault for broken links" or «перевір посилання». The interface between
the skill and its script is in [contracts/cli.md](contracts/cli.md).

**Operational notes:**
- Migration: none. The vault format does not change.
- Feature flag / config: none. The check needs no search index, so it works on an `unfinished` vault.
- Requirements: Node >= 22.13, unchanged.
- Rollback: revert the merge. A check writes nothing; approved repairs stay in the notes.

**Known limits:**
- A heading link that differs from the heading only in punctuation is reported as broken; whether
  Obsidian accepts it is open ([spec](spec.md) §8).
- Contrived link and math cases are recorded as accepted debt ([sad](sad.md) §11) and in the
  [review](_review/review-2026-12-24.md).
- Not tried in Codex, in the Obsidian app or on a real vault ([verification](verification.md)).

**Acceptance criteria delivered:** AC-01 … AC-16. The repair rules (AC-10, AC-11, AC-12, AC-16) are
agent behaviour: the tests check the skill text, and one headless Claude Code run each showed it.
