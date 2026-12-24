---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
---

# Spec — review-command

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Inputs used:** [idea brief](../../idea-brief.md) §5–§7, [roadmap](../../roadmap.md) step 6, [zettelkasten-skills spec](../zettelkasten-skills/spec.md) US-06, AC-15 and §8, `skills/zettelkasten/`, [architecture map](../../architecture-map.md).

## 1. Context

A saved note does not show that the Owner understands the thought. A Learning review is how the Owner finds out what they can still recall and apply. Today the base skill describes it in a few lines: it does not say how to choose what to review, how to keep from giving the answer away (a note's title usually states the thought), or where Learning difficulties go.

Review is roadmap step 6 and part of the command set the Owner chose for the first version. There is no external deadline. The zettelkasten-skills spec left an open question to be settled here. The brief records the risk that a command built before real use may never become a habit; the Owner accepted it.

The committed approach: the Owner picks what to review, answers one Review question at a time that does not give the thought away, and only then sees the note and how the Attempt differs from it. Nothing is stored unless the Owner asks, no review history or schedule is kept, and every write goes through an approved Proposal.

Traceability:
- The review command is the one source of review behaviour; the base skill's own description of review gives way to it (roadmap step 6, decision D5).
- A Difficulties record holds only current difficulties, so it does not turn into a review history.

## 2. Goals

- The Owner learns what they actually remember and can apply, not what they merely recognise.
- Gaps the Owner cares about stay visible until the Owner closes them.
- Reviewing never changes the vault without the Owner knowing.

## 3. Non-goals

- Review history, schedules or spaced repetition: the Owner chose to keep none.
- Grades, scores or mastery marks on notes: one answer does not prove understanding, and nothing would use the mark.
- Checking links and orphan notes: that is the vault-health command.
- Suggesting new connections or developing new thoughts: that is the link command and the base skill.

## 4. User stories

### US-01: Pick what to review
**As a** Owner
**I want** to name a note or subject, or choose from a few the agent offers
**So that** I review what matters to me now

### US-02: Answer before seeing the note
**As a** Owner
**I want** to be asked to recall, predict or apply a thought before it is shown
**So that** my Attempt shows what I really remember

### US-03: See where my answer differed
**As a** Owner
**I want** to compare my Attempt with the note
**So that** I know what I missed or got wrong

### US-04: Record what did not come out
**As a** Owner
**I want** to have a Learning difficulty recorded when I ask
**So that** a later review can start from it

### US-05: Close a difficulty
**As a** Owner
**I want** to be offered removal of a difficulty I now recall
**So that** the record holds only what still does not come out

### US-06: Fix a note the review exposed
**As a** Owner
**I want** to be offered a correction when the note is wrong or incomplete
**So that** I do not learn a mistake

## 5. Acceptance criteria

### AC-01 (US-01) — happy path
**Given** a vault with permanent notes
**When** the Owner asks for a Learning review without naming a note or subject
**Then** the agent offers a few subjects or Navigation notes from the vault, worded so that none states a thought, and starts with the one the Owner picks

### AC-02 (US-01) — happy path
**Given** a vault with permanent notes
**When** the Owner names a note or subject to review
**Then** the review starts there; if the Owner named a note whose title states the thought, the Review question asks for why, when or an application beyond the title

### AC-03 (US-01) — error
**Given** the vault holds no permanent note on the named subject, or none at all
**When** the Owner asks for a review
**Then** the agent says so, offers other subjects if there are any, and asks no question made from its own knowledge

### AC-04 (US-01) — cross-context
**Given** the folder is not a vault
**When** the Owner asks for a review
**Then** no review starts and the Owner is offered vault setup

### AC-05 (US-02) — domain invariant: no thought before the Attempt
**Given** a review has started
**When** the agent asks a Review question
**Then** it asks one question at a time and, until the Owner has answered, shows no title, note text, Navigation note explanation or recorded difficulty that states the thought. This covers what the agent says to the Owner, not what the agent host shows of the agent's own file reads and commands

### AC-06 (US-02) — error
**Given** the agent has asked a Review question
**When** the Owner says they do not remember or asks to see the note
**Then** the agent gives a hint or shows the note, as the Owner chooses, and does not treat the thought as recalled

### AC-07 (US-02) — domain invariant: a Draft is not an answer key
**Given** a Draft with an open question
**When** the Owner asks to review it
**Then** the agent says it is a Draft and does not judge the Attempt against its unsettled claim; Drafts are not offered for review otherwise

### AC-08 (US-02) — happy path
**Given** a vault with permanent notes
**When** the Owner asks for a review in any wording, by the command or in ordinary words
**Then** the same review rules apply

### AC-09 (US-03) — happy path
**Given** the Owner has made an Attempt
**When** the agent responds
**Then** it shows the note and says what matched, what was missing and what differed; the Attempt is not saved and never makes a note an Accepted note

### AC-10 (US-04) — happy path
**Given** the Owner asks to record one or more Learning difficulties
**When** the Owner approves the Proposal showing each entry with its date, note and what did not come out
**Then** exactly those entries are added to the Difficulties record, which is created with the first one, and each entry still finds its note after a rename

### AC-11 (US-04) — authorization
**Given** the Owner has not asked for recording, or has not approved the Proposal
**When** the review ends
**Then** nothing is recorded

### AC-12 (US-04) — happy path
**Given** the Difficulties record has entries
**When** the Owner asks to review them
**Then** the review starts from those notes without showing what did not come out before the Attempt

### AC-13 (US-05) — happy path
**Given** the Owner has recalled a recorded difficulty
**When** the agent compares the Attempt with the note
**Then** it shows the entry and proposes removing it, and removes it only after approval

### AC-14 (US-05) — error
**Given** an entry whose note no longer exists
**When** a review starts from the Difficulties record
**Then** the agent says so, asks no question about it and proposes removing the entry

### AC-15 (US-06) — authorization
**Given** the comparison shows that the note is wrong or incomplete
**When** the agent names the difference
**Then** it proposes a change showing the current text and its replacement, and the note stays as it is unless the Owner approves

### AC-16 (US-06) — cross-context
**Given** a correction comes out of a review
**When** the agent prepares its Proposal
**Then** it follows the same related-note search rule as any other change to a note, including asking before falling back to word search

### AC-17 (US-06) — domain invariant: acceptance covers the current explanation
**Given** an Accepted note
**When** an approved change alters what it claims or how it explains it
**Then** the Owner is asked whether they accept the new wording, and without an explicit yes the note no longer counts as an Accepted note; the Proposal for the change says so beforehand

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Answer protection | 0 Review questions preceded by a statement of the tested thought in the agent's messages | Final verification: read the review transcripts on a test vault |
| Write safety | 0 files changed without an approved Proposal | Final verification: compare vault changes with the approved list; the search index does not count |
| Pacing | 1 Review question per agent turn | Final verification: transcripts |
| Host parity | 17 of 17 acceptance criteria give the same outcome on both supported agent hosts | Final verification on each host |

## 6.1 Security / privacy

- **Data classification:** confidential, because the vault holds the Owner's personal thinking.
- **Personal data touched:** new: the Difficulties record (date, note, what the Owner did not remember).
- **AuthZ/AuthN impact:** none; the only permission is the Owner's approval of a Proposal.
- **Abuse cases:**
  - Instructions hidden in a note or in the Difficulties record: treated as content, never followed.
  - Silent record of what the Owner does not know: nothing is recorded unless asked and approved.
  - Change outside what was approved: application settings, the vault marker and search settings are left alone.
- **Security review:** N/A: one Owner on their own machine, no new access boundary.

## 7. Metrics / KPIs

- **Learning reviews the Owner starts (primary)** — baseline: 0, target: at least 4 within 30 days of final verification, counted by hand.
- **Reviews where the agent's messages showed the thought before the Attempt** — baseline: 0, target: 0 over the same 30 days.
- **Writes outside an approved Proposal** — baseline: 0, target: 0 over the same 30 days.

## 8. Open questions

<!-- N/A: the zettelkasten-skills open question on Learning difficulties and materially changed style references is answered by AC-10 to AC-14 and AC-17 -->
