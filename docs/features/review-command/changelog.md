# Changelog — review-command

## review-command — a review that does not give the answer away

**What:** a new `review` skill runs a learning review. You name a note or subject, or pick one the
agent offers. It asks one question at a time and shows the note only after your answer, then says
what matched, what was missing and what differed. On request it records what did not come out in
`_system/difficulties.md`, and offers to remove the entry once you recall it. If the note is wrong,
it proposes a correction. The `zettelkasten` skill now hands review requests to this skill, and a
change to what an Accepted note claims or explains needs your acceptance again.

**Why:** a saved note does not show that you understand the thought, and the base skill did not say
how to choose what to review or how to keep a title from giving the answer away
([spec](spec.md) §1). Key decisions: review is its own skill that reuses the base skill's rules
([ADR-0001](adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md)); difficulty
entries are found by note id ([ADR-0002](adr/0002-identify-difficulties-record-entries-by-note-id.md));
answer protection covers the agent's messages only
([ADR-0003](adr/0003-protect-the-answer-in-agent-messages-only.md)).

**How to use:** in a vault made by `vault-setup`, ask «quiz me on my notes» in any language, or
invoke the `review` skill. Say «record what I missed» to keep a difficulty, and «review my
difficulties» to start from the record.

**Operational notes:**
- Requirements: unchanged.
- Migration: none. Feature flag: none. The Difficulties record is created with its first entry.
- Rollback: revert the merge and reinstall the plugin. Notes stay as they are; `_system/difficulties.md`
  stays as a plain file.

**Acceptance criteria:** AC-01 to AC-17 are stated in the skills and checked by text tests. All but
AC-07 were tried in headless Claude Code ([verification](verification.md)).

**Known limits:**
- Nothing enforces the rules: an agent that does not load the skill does not follow them.
- The agent host may still show the note's title or content in its own file reads and commands.
- No review history, schedule or grades, by choice.
- Codex and interactive Claude Code are not verified.
