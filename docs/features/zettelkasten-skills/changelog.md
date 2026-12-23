# Changelog — zettelkasten-skills

## zettelkasten-skills — the note rules are stated, and nothing changes unseen

**What:** the `zettelkasten` skill now states the rules it works by. A change to an existing note is
proposed with the old and the new text side by side. A disputed claim is saved only as a draft that
keeps both positions. Writing without the Owner's explanation (direct mode) opens only after 10
accepted notes, 3 accepted examples of the form asked for and an accepted trial note of that form.
After writing, the skill asks whether the Owner accepts the wording and records it only on a yes.

**Why:** the skill shipped without acceptance criteria, so the Owner's wording could change unseen
and the accepted count could stay at 0 ([spec](spec.md) §1, §8). Key decisions: the rules are held
by skill instructions only, no script enforces them
([ADR-0001](adr/0001-enforce-note-rules-by-skill-instructions-only.md)); explanatory forms come from
a fixed list ([ADR-0002](adr/0002-name-explanatory-forms-from-a-fixed-list.md)); rules that always
apply live in `SKILL.md` ([ADR-0003](adr/0003-keep-always-on-rules-in-skill-md.md)).

**How to use:** in a vault made by `vault-setup`, explain a thought and ask to save it. Approve the
proposal, then say whether you accept the written wording.

**Operational notes:**
- Requirements: unchanged.
- Migration: none. Feature flag: none. Existing vaults and their agreements need no change.
- Rollback: revert the merge and reinstall the plugin. Notes already written stay as they are.

**Acceptance criteria:** AC-01 to AC-15 (18 with AC-02b, AC-06b and AC-10b) are stated in the skill
and most of their clauses are guarded by text tests. Tests show the rule is written, not that an
agent follows it. AC-01, AC-05, AC-06, AC-07, AC-10, AC-10b (proposal only) and AC-12 were tried in
headless Claude Code ([verification](verification.md)).

**Known limits:**
- Nothing enforces the rules: an agent that does not load the skill does not follow them.
- Codex and interactive Claude Code are not verified.
- The write and acceptance of a trial note, and direct mode after it opens (AC-11), were not run.
- Search by meaning did not run in the latest runs (the command was denied), so they used word
  search.
