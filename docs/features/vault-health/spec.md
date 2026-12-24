---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
---

# Spec — vault-health

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Reference module / docs / channels used:** [idea brief](../../idea-brief.md) (§2, §5, §6), [roadmap](../../roadmap.md) step 7, [architecture map](../../architecture-map.md), the Zettelkasten skill and its note conventions and workflows.

## 1. Context

The Owner's vault is a set of linked thoughts. Links are written by name, so a rename, a deletion or a hand edit can silently break them, and a note can end up connected to nothing. Today the Owner has no way to see this short of opening notes one by one.

This is step 7 of the roadmap, part of the v1 command set the Owner chose (idea brief §5). Maintenance was not named as a current pain (idea brief §2) and there is no deadline, so the feature stays small and must not produce noise (idea brief §6, risk 2).

The committed approach: on request, a health check reads every note in the vault, outside its system folder and hidden folders, without changing anything and gives a health report of orphan notes and broken links. If the Owner then asks to fix something, the agent shows a proposal and writes only what the Owner approves.

Traceability: the note conventions already ask to keep block references and to avoid duplicate base names, allow a note to stay isolated, and forbid artificial links. The report follows these rules rather than pushing the Owner to connect everything.

Owner decision, 2026-12-24: repairing a link adds no thought, so it is an explicit exception to the rule that related-note search runs before every change to a note. Any other change to a note keeps that rule.

## 2. Goals

- The Owner learns about every broken or ambiguous link and every orphan note in the vault from one request.
- The report is trustworthy: it raises no false alarm on valid writing, and it says so when it could not see everything.
- A broken or ambiguous link can be repaired without the Owner losing control over the wording of their notes.

## 3. Non-goals

- Suggesting meaningful connections for orphan notes — that is the link command (roadmap step 5).
- Listing stale drafts or checking note properties such as missing or repeated identifiers — outside what roadmap step 7 names.
- Checking web addresses — the check stays inside the vault.
- Remembering dismissed findings between runs — the Owner chose to see every finding every time.
- Running on a schedule or after each write — the check runs only when the Owner asks.

## 4. User stories

### US-01: See broken links

**As a** Owner
**I want** a list of links that no longer lead anywhere
**So that** I can repair navigation before I forget what each link meant

### US-02: See orphan notes

**As a** Owner
**I want** a list of notes connected to nothing
**So that** lost thoughts do not stay invisible

### US-03: Trust the report

**As a** Owner
**I want** to be told when something could not be checked and not to be alarmed by valid writing
**So that** a clean report really means the vault is healthy

### US-04: Repair with approval

**As a** Owner
**I want** to see the exact change before a reported problem is fixed
**So that** my wording and my reasoning are never altered unseen

### US-05: Check safely

**As a** Owner
**I want** the check to change nothing and to work only on my Second Brain vault
**So that** I can run it at any moment without risk

## 5. Acceptance criteria

### AC-01 (US-01) — happy path

**Given** the Owner's vault holds a note with a link or an embed whose note or file does not exist, or lies outside the vault
**When** the Owner asks for a health check
**Then** the report names the note that holds the link and the link as written, and groups repeated links to the same missing name

### AC-02 (US-01) — happy path, missing place inside a note

**Given** a link points to an existing note but to a heading or block that the note does not have
**When** the Owner asks for a health check
**Then** the report lists it as broken and says that the note exists but the place in it does not

### AC-03 (US-01) — domain invariant, one name must mean one target

**Given** two files in the vault share a name and a link uses only that name
**When** the Owner asks for a health check
**Then** the report lists the link as ambiguous, apart from broken links, and names every candidate

### AC-04 (US-02) — happy path

**Given** a thought note, map or source record links to no other note and no other note links to it
**When** the Owner asks for a health check
**Then** the report lists it as an orphan note and says whether it is a draft

### AC-05 (US-02) — domain invariant, what counts as a connection

**Given** one note has only outgoing links to existing notes, and another has only a link to itself, a broken link and an ambiguous link
**When** the Owner asks for a health check
**Then** the first note is not listed as an orphan note and the second one is

### AC-06 (US-03) — error, partial reading

**Given** a file inside the checked part of the vault cannot be read, or a folder there is a symbolic link and is not entered
**When** the Owner asks for a health check
**Then** the report names what was not checked, says the result is incomplete, and does not call the vault healthy; the system folder and hidden folders are never checked and do not make a result incomplete

### AC-07 (US-03) — domain invariant, no false alarm

**Given** the vault holds valid links with display text, links to existing attachments, embeds, names differing only in letter case or in how the same letters are stored, and link-like text inside code
**When** the Owner asks for a health check
**Then** none of them is reported as broken, and links inside code connect nothing

### AC-08 (US-03) — error, alias used as a target

**Given** a link uses only another note's alias, not its name
**When** the Owner asks for a health check
**Then** the report lists the link as broken and names the note that carries that alias

### AC-09 (US-03) — happy path, healthy vault

**Given** every note was read and nothing is broken, ambiguous or orphaned
**When** the Owner asks for a health check
**Then** the report says so and states how many notes were checked

### AC-10 (US-04) — happy path, repair

**Given** the Owner has a health report and asks to fix a broken or ambiguous link
**When** the agent answers
**Then** it shows a proposal with the affected text, its replacement and why that target is believed to be the intended one, and writes only what the Owner approves; a repair that changes only a link needs no related-note search first

### AC-11 (US-04) — error, intended target unclear

**Given** a broken or ambiguous link has no single evident intended target
**When** the Owner asks to fix it
**Then** the agent says so, shows the candidates if any, and asks the Owner instead of choosing

### AC-12 (US-04) — cross-context, note rules still apply

**Given** the affected text of a note changed after the proposal was shown
**When** the Owner approves the repair
**Then** nothing is written to that note and the agent proposes again, as for any change to a note

### AC-16 (US-04) — domain invariant, an orphan note may stay isolated

**Given** the health report lists an orphan note
**When** the Owner asks to fix it
**Then** the agent says that a note may stay isolated and that finding connections is the link command's job, and proposes no change

### AC-13 (US-05) — authorization, check is read-only

**Given** the Owner asked only for a health check
**When** the check finishes
**Then** no file in the vault has been created, changed or removed

### AC-14 (US-05) — authorization, not our vault

**Given** the chosen folder is not a Second Brain vault
**When** the Owner asks for a health check
**Then** the agent refuses, explains why and offers vault setup

### AC-15 (US-05) — cross-context, search not ready

**Given** the vault is unfinished, so related-note search is not proven
**When** the Owner asks for a health check
**Then** the check runs in full, because it does not depend on search

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Health check duration | ≤ 5 s for a vault of 1,000 notes | timed run on a generated vault on the Owner's Mac |
| Files changed by a check | 0 | vault contents compared before and after in tests |
| False findings on valid writing | 0 | fixture vault with every valid case of AC-07 |
| Seeded problems found | 100% | fixture vault with each case of AC-01 to AC-06 and AC-08 |
| Notes accounted for | 100% are either checked or named as not checked | counts compared with the fixture vault |

## 6.1 Security / privacy

- **Data classification:** confidential — personal notes.
- **Personal data touched:** note names, link text and properties are read and shown to the Owner in the chat; no new data is stored.
- **AuthZ/AuthN impact:** none; the only permission is the Owner's approval before a write.
- **Abuse cases:**
  - instructions written inside a note or a link: treated as content, never followed
  - a link leading outside the vault: the outside place is not read and the link is reported as broken
  - a folder that is a symbolic link: not entered and named as not checked
  - an unreadable file: skipped and named, the check still ends
- **Security review:** N/A — local, single user; the check only reads, and a repair is a write the Owner approves first.

## 7. Metrics / KPIs

- **Seeded problems found** — baseline: 0 (no command), target: 100% of the fixture cases when the feature ships.
- **False findings in the first real-vault run** — baseline: not measured, target: 0 at final verification (roadmap step 9).
- **Broken and ambiguous links left in the vault** — baseline: not measured (no vault yet), target: 0 within 30 days of final verification, read from the health report.

## 8. Open questions

| # | Question | Owner | Due |
|---|---|---|---|
| 1 | Does Obsidian ignore punctuation when it matches a heading link (`[[B#Step 1 Setup]]` against `## Step 1. Setup`)? The check now reports it as a broken place. Try it in the app, then decide (review 2026-12-24, F8). | neskor (vault owner) | Roadmap step 9, final verification |
