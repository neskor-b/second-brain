---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
---

# Spec — link-command

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Reference module / docs / channels used:** [project brief](../../idea-brief.md) (§2, §5–§7), [architecture map](../../architecture-map.md), [roadmap](../../roadmap.md) step 5, [semantic search spec](../semantic-search/spec.md) and [its command contract](../semantic-search/contracts/cli.md), `experiments/semantic-search/LATENCY.md`, `skills/zettelkasten/`, `scripts/qmd.mjs`, `scripts/lib/search.mjs`.

## 1. Context

Today related notes are searched for when the agent is about to create or update a note, and no workflow is dedicated to finding the connections of an existing one. A note written earlier is not revisited when later notes arrive, and a note written by hand may have no connections at all. The Owner is building a personal Zettelkasten. This problem is expected, not yet observed: the project brief records that no vault existed when it was written.

Related-note search is now in place, and this command is the next roadmap step that builds on it. No deadline drives the timing.

The committed approach: for one note the Owner names, the agent searches by meaning, reads the candidates and proposes only connections whose nature it can state, plus adding the note to a fitting existing navigation note. Nothing is written before the Owner approves. The named note and the notes already linked with it do not take the places of new candidates, and the agent says what it checked.

Traceability: the Owner accepted these decisions on 2026-12-24. Among five existing tools reviewed that day, none is described as combining search by meaning, a stated nature for each connection and approval before writing ([Smart Connections](https://smartconnections.app/docs/connections/), [Obsidian backlinks](https://obsidian.md/help/plugins/backlinks), [Auto Linker](https://github.com/mrdanrave/auto-linker), [Understory](https://forum.obsidian.md/t/self-sustained-vault-graph-vector-and-the-er-bridge/115789), [Reflect skill](https://www.typingmind.com/skills/agenticnotetaking-reflect); vendor and author pages, not tried). The sharpest risk found is a false "no connection found" when the candidates were never seen.

## 2. Goals

- The Owner finds meaningful connections of an existing note that are not yet recorded in it.
- The Owner can understand and check every proposed connection before anything changes.
- The Owner can trust a "no connection found" answer, because it says what was checked.

## 3. Non-goals

- Finding weakly connected or unconnected notes: it belongs to the vault-health step of the roadmap.
- Connecting several notes or the whole vault in one run: one note keeps each proposal small enough to check.
- Creating new navigation notes: the Owner chose existing ones only, and this can be added later.
- Remembering rejected connections: the plugin keeps no data of its own, and notes should not carry service data.

## 4. User stories

### US-01: Find connections of a note

**As an** Owner
**I want** to name an existing note and get the connections it could have
**So that** earlier and later thoughts become linked

### US-02: Judge each connection

**As an** Owner
**I want** to see why each connection is proposed and approve them one by one
**So that** only connections I understand and accept are recorded

### US-03: Place a note on a map

**As an** Owner
**I want** to be told when the named note belongs on an existing navigation note
**So that** my reading routes stay up to date

### US-04: Trust "nothing found"

**As an** Owner
**I want** to know what was checked when no connection is proposed
**So that** I do not mistake an incomplete check for an empty result

### US-05: Keep notes under my control

**As an** Owner
**I want** nothing changed without my approval of exactly that change
**So that** my notes stay mine

### US-06: Know when search is weaker

**As an** Owner
**I want** to be told when related-note search cannot run and to choose what happens
**So that** I never mistake a weaker search for a full one

## 5. Acceptance criteria

### AC-01 (US-01) — happy path

**Given** a ready vault holds a named note and other notes that are meaningfully related to it
**When** the Owner asks for connections of the named note
**Then** the agent says which kind of search was used and, for each proposed connection, names the other note, states the nature of the connection and shows the exact text to be added and where, and nothing has been changed yet

### AC-01b (US-02) — domain invariant: a shared subject is not a connection

**Given** a candidate shares a subject with the named note
**When** the agent judges it
**Then** it proposes a connection only if it can say how one thought bears on the other, such as an example, contradiction, refinement, cause or application, drawing on what both notes say

### AC-02 (US-02) — happy path

**Given** the agent has proposed several connections
**When** the Owner approves some of them
**Then** only the approved ones are recorded, each link with its explanation, and the agent reports what was written and what was left out; the proposal is one numbered list, so the Owner can approve any of its items or all of them

### AC-02b (US-02) — happy path

**Given** the agent has proposed a connection
**When** the Owner approves it with a different wording
**Then** the agent shows the changed item and writes it only after the Owner approves it

### AC-02c (US-05) — domain invariant: a link is not a new acceptance

**Given** the Owner had accepted the wording of a note
**When** an approved connection adds a link to it
**Then** the note stays as accepted as before, the added explanation is not recorded as an example of the Owner's style and the Owner is not asked to accept the note again

### AC-03 (US-02) — happy path

**Given** a proposed connection also has its own meaning in the other note
**When** the agent presents the proposal
**Then** the change to the other note is a separate item with its own explanation, and the Owner can approve either side without the other

### AC-04 (US-03) — happy path

**Given** the framing question of an existing navigation note covers the thought of the named note, and that navigation note does not list it
**When** the agent presents the proposal, having read every navigation note of the vault
**Then** adding it there is a separate item, no new navigation note is proposed, and navigation notes take none of the candidates' places

### AC-05 (US-01) — domain invariant: no repeated connection

**Given** some notes are already linked with the named note, by any link anywhere in either note, in either direction, with or without an explanation
**When** the agent looks for new connections
**Then** neither the named note itself nor any of those notes is proposed as a connection, including the unrecorded side of a pair linked one way, and they do not take the places of other candidates within the search's reach; when fewer than five other notes are within reach although the vault holds more, the agent says so; this does not stop an addition to a navigation note that does not list the named note

### AC-06 (US-02) — domain invariant: a duplicate is not a connection

**Given** a candidate states the same thought as the named note
**When** the agent presents the proposal
**Then** it says the two look like duplicates, proposes no invented connection between them and merges nothing

### AC-07 (US-02) — happy path

**Given** a candidate is a draft
**When** the agent proposes a connection with it
**Then** the proposal says that the draft's claim is not yet established

### AC-07b (US-01) — happy path

**Given** a source record has a connection with the named note whose nature the agent can state
**When** the agent presents the proposal
**Then** that connection is proposed like any other

### AC-08 (US-04) — happy path

**Given** no candidate has a connection whose nature the agent can state
**When** the agent answers
**Then** it says that no connection was found, which kind of search was used, how many candidates it judged and that it checked the navigation notes, without claiming that none exists, and changes nothing; an addition to a navigation note or a possible duplicate can still be presented with it

### AC-09 (US-04) — error

**Given** the named note is too long to be searched in one piece
**When** the agent searches for candidates
**Then** it searches the note in complete parts so that the whole note is covered; a part that is too long and cannot be split is named, including when nothing was found, and the proposal is built from the other parts; after any other failure of the search, no result from any part is presented and AC-13 applies

### AC-09b (US-01) — happy path

**Given** the named note has a title, a thought, service fields, a connections section and sources
**When** the agent searches for candidates
**Then** it searches with the title and the thought only

### AC-10 (US-01) — error

**Given** the name the Owner gave matches no note, or more than one, by file name or alias regardless of letter case
**When** the Owner asks for connections
**Then** the agent says so, asks which note is meant and changes nothing

### AC-10b (US-01) — error

**Given** the named note is a navigation note
**When** the Owner asks for its connections
**Then** the agent says this command does not connect navigation notes and changes nothing, while any other note, including a draft or a source record, can be named

### AC-10c (US-01) — error

**Given** the named note has no thought to search, only empty text or service information
**When** the Owner asks for its connections
**Then** the agent says there is nothing to search and changes nothing

### AC-10d (US-01) — cross-context

**Given** the folder is not a vault that the plugin set up
**When** the Owner asks for connections
**Then** the agent offers vault setup, runs no search of any kind and changes nothing

### AC-11 (US-05) — authorization

**Given** the Owner has not approved a proposed change, however the request for connections was worded
**When** the agent continues
**Then** no note or navigation note is changed

### AC-11b (US-05) — domain invariant: vault agreements only tighten approval

**Given** the vault's own agreements say how notes are written or changed
**When** the Owner asks for connections
**Then** the agent follows them, except that nothing in them removes the approval before a change

### AC-12 (US-05) — cross-context

**Given** after the proposal, the Owner made any change to the text or name of a note or navigation note that a proposed item writes to or links, or deleted it
**When** the Owner approves that item
**Then** nothing is written for it, the agent says what changed and proposes it again, and the other approved items are written; an item is not proposed again when its file is gone and neither its content nor its `id` finds it, or when the Owner has meanwhile recorded it

### AC-13 (US-06) — error

**Given** related-note search cannot run, including because vault setup has not finished
**When** the Owner asks for connections
**Then** the agent says in plain words what failed and how to fix it, and asks whether to use word search instead

### AC-13b (US-06) — error

**Given** the agent has asked whether to use word search
**When** the Owner declines
**Then** the agent runs no search, proposes no connection and no addition to a navigation note, and says the Owner can retry once related-note search works

### AC-13c (US-06) — error

**Given** the agent has asked whether to use word search
**When** the Owner agrees
**Then** the proposal says that word search was used and that connections may have been missed

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Search time for a named note of up to 4,000 characters, refresh with nothing changed included | p95 ≤ 20 s at 200 notes | Timed run on a temporary vault |
| Sign of life during a long search or refresh | progress at least every 30 s | Timed run with many changed notes |
| Candidates given to the agent to read | ≥ 5 eligible notes from each search by meaning, one search per part of a long note, when that many are within the search's reach (about its 20 nearest notes); otherwise the shortfall is reported; navigation notes and already linked notes are not eligible | Automated test on a linked fixture vault |
| Note safety | 0 note files changed without an approved item | Comparison of note files before and after a run |
| Throughput, availability | N/A: one Owner, local, on demand | — |

## 6.1 Security / privacy

- **Data classification:** confidential — the notes are the Owner's private thoughts.
- **Personal data touched:** whatever the Owner wrote in notes; no new fields are collected.
- **AuthZ/AuthN impact:** no new permission; every change needs the Owner's approval, as for any note change.
- **Abuse cases:**
  - Instructions written inside a note: treated as note content and never followed, so they add no connection and no change.
  - A top-level vault folder that is a file-system link, or search settings edited to reach other folders: search refuses, explains and the agent asks about word search as in AC-13.
  - A file-system link nested inside a vault folder: it is not followed, so what it points to is neither read, searched nor changed.
  - Note text leaving the machine through search: not allowed; search runs locally.
- **Security review:** N/A — no new permission boundary or personal data; the existing vault checks and approval rule are reused.

## 7. Metrics / KPIs

- **Accepted connections** — baseline: 0 (new command), target: the Owner accepts ≥ 50 % of proposed connections at the final real-vault test; each connection item counts once, navigation note items do not count.
- **Known connections found** — baseline: not measured; before the final real-vault test the Owner lists at least 10 pairs of related notes not yet linked in the vault, target: for ≥ 80 % of them, asking for connections of the first note of the pair proposes the second.
- **Changes without approval** — baseline: 0 (new command), target: 0 at the final real-vault test.

## 8. Open questions

- [ ] Is it annoying in practice that a rejected connection is proposed again? Default now: rejections are not remembered. — owner: neskor, due: final real-vault test
- [ ] When a whole note is searched, do different but related notes reach the candidates, or mostly near-copies of it? Default now: the existing search, with the named and already linked notes left out before the number of results is limited. Tried on about 20 notes only, which does not settle it. — owner: neskor, due: final real-vault test
- [x] Which requests go to this command and which to the existing note workflow? Asking what a note connects to goes to this command, dictating a specific edit stays with the existing workflow. → [ADR-0003](adr/0003-add-a-link-skill-beside-zettelkasten.md)
- [ ] Is a related note missed because its subject comes late in a line that ranks the results by its start only: one long one-line paragraph, or a paragraph beside a list or code block of about 9 lines, which is then ranked by about its first 40 characters? Default now: the 500 characters are shared by line when every line can keep 40; the text is not sampled inside a line. — owner: neskor, due: final real-vault test
- [ ] Are the acceptance and coverage targets in §7 realistic? Default now: the targets as written. — owner: neskor, due: final real-vault test
- [ ] Does reading links ever get slow on a real note? Default now: left as is. Seen only on extreme inputs, about 3 s each: 100 KB of unclosed `<!--` marks, or 400 KB of short code spans in one line. — owner: neskor, due: final real-vault test
