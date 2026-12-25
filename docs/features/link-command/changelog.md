# Changelog — link-command

## link-command — connections for a note you already have

**What:** a new `link` skill finds the connections of one note you name. It searches by meaning,
reads the candidates and proposes, as one numbered list, only connections whose nature it can state,
plus adding the note to a fitting existing navigation note. It writes only the items you approve.
Notes already linked with the named one are not proposed again. When nothing is found, it says what
was checked. If search by meaning cannot run, it says why and searches by words only if you agree.

**Why:** a note written earlier is not revisited when later notes arrive, and a note written by hand
may have no connections at all ([spec](spec.md) §1). Key decisions: the scripts report facts and the
skill judges ([ADR-0001](adr/0001-have-scripts-report-link-facts-and-the-skill-judge-and-write.md));
linked notes are left out before the number of results is limited
([ADR-0002](adr/0002-exclude-linked-notes-inside-search-before-the-result-limit.md)); `link` is its
own skill beside `zettelkasten` ([ADR-0003](adr/0003-add-a-link-skill-beside-zettelkasten.md)).

**How to use:** in a vault made by `vault-setup`, ask what a note connects to, in any language, or
invoke the `link` skill. Approve items by number, or all of them. Dictating a specific link stays
with `zettelkasten`.

**Operational notes:**
- Requirements: unchanged.
- Migration: none. Feature flag: none. No new data is stored.
- Rollback: revert the merge and reinstall the plugin. Links already written stay in the notes as
  ordinary text.

**Acceptance criteria:** AC-01 to AC-13c. The script behaviour is checked by tests, partly with the
real `qmd`; what the agent does is stated in the skill and checked by text tests only
([verification](verification.md)).

**Known limits:**
- The `link` skill has not been run in Claude Code or Codex (roadmap step 9).
- A subject that comes late in one long line, or only in some blocks of a long note, may be missed
  when the results are ranked.
- A very long note is slow: about 6 minutes for 15,900 characters in 100 parts.
- A rejected connection can be proposed again, by choice.
