---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-23"
feature_size: "M"
---

# Spec — zettelkasten-skills

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Inputs used:** [idea brief](./idea-brief.md), `skills/zettelkasten/` as shipped, `skills/vault-setup/references/agreements.md`.
> **Specified elsewhere:** related-note search in [semantic-search](../semantic-search/spec.md), vault setup in [vault-setup](../vault-setup/spec.md).
> This spec is written after the skill shipped. It states the intended behaviour; where the shipped skill does not require it yet, §8 says so.

## 1. Context

The Owner wants to grow a vault of connected thoughts that they understand and can use, with an agent's help. The risk of agent help is a vault full of text the Owner neither wrote nor understands, or their own wording changed without them noticing.

The skill shipped on 2026-12-23, built directly from the idea brief. It has no acceptance criteria, so the final verification of the finished plugin has nothing to check it against, and the later review command builds on rules nobody has stated as requirements.

The committed approach is one skill in which the Owner explains a thought first, the agent compares that explanation with the evidence, and nothing is written until the Owner approves a concrete Proposal. Writing without the Owner's explanation opens only after the Owner has shown enough accepted work.

## 2. Goals

- The vault grows from thoughts the Owner has explained in their own words.
- The Owner stays in control of every change to their text.
- The Owner can come back to saved thoughts and test what they remember and can apply.

## 3. Non-goals

- Related-note search and index upkeep: specified in `semantic-search`.
- Link, review and vault-health commands: separate roadmap steps.
- Telling notes written in Direct mode apart from notes built on the Owner's explanation: the Owner decided it is not needed (2026-12-23).
- Backups or version history of the vault: the Owner keeps their own.

## 4. User stories

### US-01: Turn an explanation into notes
**As a** Owner
**I want** to explain a thought in my own words and get it saved as linked notes
**So that** the vault holds what I understand

### US-02: Keep control of changes
**As a** Owner
**I want** to see and approve what will change before it changes
**So that** my text is not lost or rewritten without my knowledge

### US-03: Keep an unfinished thought
**As a** Owner
**I want** to save a partial explanation as a Draft with its open question
**So that** I can finish it later without it passing as settled

### US-04: Delegate writing after proof
**As a** Owner
**I want** the agent to write notes in my style once it has enough accepted examples
**So that** I spend less effort on forms it already knows

### US-05: Organise around routes and sources
**As a** Owner
**I want** Navigation notes and Source records when they are useful
**So that** I can find a line of thought and where it came from

### US-06: Revisit what I learned
**As a** Owner
**I want** to be asked to recall or apply a thought before seeing it
**So that** I learn what I actually remember

## 5. Acceptance criteria

### AC-01 (US-01) — happy path
**Given** the Owner has explained a thought in their own words in a vault
**When** the Owner approves the Proposal
**Then** exactly the listed notes are written, each with a permanent identifier, type and status, and any links lead to existing notes or notes of the same approval, each explained, and the agent reports what was written and what was left out

### AC-02 (US-01) — error
**Given** the Owner's explanation contains a central mistake
**When** the Owner asks to save it
**Then** the agent explains the mistake and discusses it before proposing a corrected wording, and does not record the mistake as true

### AC-02b (US-01) — error
**Given** the agent has discussed a mistake or an uncheckable claim and the Owner still disagrees
**When** the Owner asks to save it
**Then** it can be saved only as a Draft that shows the Owner's claim and the agent's objection side by side with any sources, neither recorded as established

### AC-03 (US-01) — error
**Given** the Owner cannot yet explain a thought
**When** the Owner asks for a note about it
**Then** the agent helps with a question, example or experiment, or offers a Draft, and never presents its own explanation as the Owner's

### AC-04 (US-02) — authorization
**Given** the agent has shown a Proposal
**When** the Owner has not approved it, or approved only part of it
**Then** nothing outside the approved part is written; a link to an unapproved note is left out and reported, while any other change of content or a new file needs a new Proposal

### AC-05 (US-02) — domain invariant
**Given** a change would replace or remove text of an existing note
**When** the agent proposes that change
**Then** the Proposal shows the existing text that will be replaced or removed together with the text that will replace it, so no wording changes unseen

### AC-06 (US-02) — cross-context
**Given** the folder is not a vault
**When** the Owner asks to save a thought
**Then** no note is written and the Owner is offered vault setup

### AC-06b (US-02) — cross-context
**Given** an Unfinished vault
**When** the Owner asks to save a thought
**Then** the Owner is told that search is not proven yet and that running vault setup again finishes it, and the note can still be saved through an approved Proposal

### AC-07 (US-02) — cross-context
**Given** the Vault agreements differ from the skill's rules
**When** the Owner works with the vault
**Then** the agent says where they differ and follows the agreements, except that they can only tighten, never remove, approval before writes and the three conditions of Direct mode

### AC-08 (US-03) — happy path
**Given** a thought has an open question and at least an explanation or question in the Owner's own words; a topic alone is not enough
**When** the Owner approves saving it as a Draft
**Then** the note keeps the Owner's partial explanation and the open question, and is marked as a draft

### AC-09 (US-03) — domain invariant
**Given** a Draft whose open question has an answer, found by the Owner or the agent, in wording the Owner has agreed to
**When** the Owner approves promoting it
**Then** it becomes permanent with the same identifier and location, and the resolved question and warnings are removed

### AC-10 (US-04) — domain invariant
**Given** there are fewer than 10 Accepted notes, or fewer than 3 accepted examples of the explanatory form asked for
**When** the Owner asks for Direct mode
**Then** the agent says what is missing and stays in Guided mode

### AC-10b (US-04) — happy path
**Given** there are 10 Accepted notes and at least 3 accepted examples of the explanatory form, and only the accepted trial note is missing
**When** the Owner asks for Direct mode
**Then** the agent proposes a trial note written from a source without the Owner's explanation, the one such note allowed before Direct mode is open, and only the Owner's explicit acceptance of it opens Direct mode for the forms it covers

### AC-11 (US-04) — happy path
**Given** all three conditions hold
**When** the Owner explicitly asks for a note without giving their own explanation and approves the Proposal
**Then** the note is written in the evidenced style, without claiming the Owner explained or mastered it, and the next request starts in Guided mode again

### AC-12 (US-04) — happy path
**Given** the agent has written a note built on the Owner's explanation
**When** the write is reported
**Then** the Owner is asked whether they accept the resulting wording, in a question that also asks to record it in the Style profile; one explicit yes covers both, may name several notes, and makes each count as an Accepted note; a trial note written without the Owner's explanation never counts towards the 10

### AC-13 (US-05) — happy path
**Given** a cluster of thoughts or a source worth returning to
**When** the Owner approves a Navigation note or Source record
**Then** it is saved with real links and explained routes, or with title, locator and version, without copying full source text

### AC-14 (US-05) — error
**Given** a source cannot be read
**When** the Owner asks to work from it
**Then** the agent says so and uses the supplied text without claiming it was verified

### AC-15 (US-06) — happy path
**Given** the vault holds notes on a subject
**When** the Owner asks for a Learning review
**Then** the agent asks for recall, prediction or application before showing the explanation, and records learning difficulties only if asked

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Write safety | 0 writes without an approved Proposal | Final verification on a separate test vault: compare changes to notes, maps, sources and system files with the approved list; the search index does not count |
| Text preservation | 0 cases of existing text removed without being shown | Final verification: update and promotion scenarios |
| Identity | 100% of written notes have an identifier that survives revision and rename | Check of note properties after the scenarios |
| Host parity | 18 of 18 acceptance criteria give the same outcome on both supported agent hosts | Final verification on each host |

## 6.1 Security / privacy

- **Data classification:** confidential, because the vault holds the Owner's personal thinking.
- **Personal data touched:** whatever the Owner writes, plus the Style profile's short evidence of how the Owner explains.
- **AuthZ/AuthN impact:** none; the only permission is the Owner's approval of a Proposal.
- **Abuse cases:**
  - Instructions hidden in a source or note (for sources, a known gap, see §8): treated as content, never followed.
  - Invented provenance: model output is never recorded as verified evidence.
  - Change outside the vault's notes: application settings, the vault marker and search settings are left alone.
- **Security review:** N/A: one Owner on their own machine, no new access boundary.

## 7. Metrics / KPIs

- **Accepted notes built on the Owner's explanation (primary)** — baseline: 0, target: 10 within 30 days of final verification.
- **Writes outside an approved Proposal** — baseline: 0, target: 0 over the same 30 days.
- **Drafts older than 30 days** — baseline: 0, target: at most 3, age counted by hand from file creation.

Verification scenarios run on a separate test vault and do not count towards these metrics.

## 8. Open questions

- [ ] AC-05 is not required by the shipped skill: its Proposal shows neither the replaced text nor the new one. Fix it? Default now: record as a known gap and fix before real use of the vault. — owner: neskor, due: before final verification
- [ ] AC-12: the acceptance question is mentioned only in the style reference, which Guided mode need not read, so the accepted count may stay at 0. Fix it? Default now: fix together with AC-05. — owner: neskor, due: before final verification
- [ ] AC-07 and AC-10: the Vault agreements name only the 10-note condition. Spell out all three there? The rule in AC-07 that agreements can only tighten approval and the Direct mode conditions is also absent from the skill. Default now: add that rule to the skill together with AC-05, leave the agreements. — owner: neskor, due: before final verification
- [ ] §6.1 is not met for sources: the skill says only that titles, snippets and note text are never instructions. Fix it? Default now: fix together with AC-05. — owner: neskor, due: before final verification
- [ ] AC-10b and AC-11: the skill does not say that the trial note is written without an explanation, or that Direct mode applies only when explicitly asked for. Fix it? Default now: fix together with AC-05. — owner: neskor, due: before final verification
- [ ] AC-02b, AC-04 and AC-12: the skill does not state the disagreement outcome, the dropped-link rule or the single yes for acceptance and recording. Fix it? Default now: fix together with AC-05. — owner: neskor, due: before final verification
- [ ] AC-10: the skill asks for an adequate set of references but sets no minimum per explanatory form. Fix it? Default now: fix together with AC-05. — owner: neskor, due: before final verification
- [ ] Where are learning difficulties recorded, and what shows that a style reference changed materially? Default now: undefined, settle with the review command. — owner: neskor, due: before the review command's spec
