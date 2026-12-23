---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-23"
feature_size: "S"
---

# Spec — semantic-search

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Reference module / docs / channels used:** [idea brief](./idea-brief.md) (§2, §5–§8), [project brief](../../idea-brief.md) (§2–§3), [architecture map](../../architecture-map.md), [roadmap](../../roadmap.md) step 4, `skills/zettelkasten/`, `scripts/qmd.mjs`.

## 1. Context

Before proposing a note, the agent looks for related notes by matching words only. A thought the
Owner phrases differently from an earlier note, or partly in another language, can be missed, so the
vault collects duplicates and unlinked thoughts. In the retrieval experiment, the search engine's
own word matching returned none of 39 reworded queries (`experiments/retrieval-uk/RESULTS.md`).
The agent's present search, which also tries synonyms and translations, has not been measured.

The vault can now be set up and notes can be written through the plugin, so this is the point where
duplicates start to accumulate. Linking existing notes (roadmap step 5) builds on the same search.

The committed approach: before proposing a note, the agent refreshes the search index and runs
related-note search by meaning. If that search cannot run, the agent says why and uses word search
only with the Owner's consent.

Traceability: both decisions were accepted by the Owner on 2026-12-23 ([idea brief](./idea-brief.md)
§7). Implementation constraints stay in its §5.

## 2. Goals

- A thought the Owner already recorded is usually found before a second note about it is proposed,
  even when it is phrased differently.
- Related-note search sees the vault as it is now, including changes the Owner made by hand.
- The Owner always knows whether a proposal rests on related-note search or word search.
- The Owner can tell that a long refresh is still working.

## 3. Non-goals

- Suggesting links for existing notes: it is roadmap step 5 and reuses this search.
- A search command the Owner uses on its own: no such workflow has been asked for.
- Choosing or comparing search models: the model was chosen by experiment.
- Installing or repairing search: vault setup already owns that.

## 4. User stories

### US-01: Find a reworded thought

**As an** Owner
**I want** notes with the same idea found even when I word it differently
**So that** I extend a note instead of duplicating it

### US-02: Find across languages

**As an** Owner
**I want** related notes found when my wording mixes languages differently from the note
**So that** English terms and quotations do not hide earlier thoughts

### US-03: Search the current vault

**As an** Owner
**I want** my own edits to be searched without any extra step
**So that** results match what is in the vault now

### US-04: Know when search is weaker

**As an** Owner
**I want** to be told when related-note search cannot run and to choose what happens
**So that** I never mistake a weaker search for a full one

### US-05: See why notes are related

**As an** Owner
**I want** the proposal to name the related notes found and how they relate
**So that** I decide whether to create, extend or link

### US-06: Follow a long refresh

**As an** Owner
**I want** to see that a long index refresh is still working
**So that** I do not interrupt it or think the agent is stuck

## 5. Acceptance criteria

### AC-01 (US-01) — happy path

**Given** a ready vault holds the fixed test set of notes
**When** each test thought is searched for in different words
**Then** the note stating it is among the first five results, all of which the agent reads, for at least 80 % of them, and before proposing anything the agent names the related notes and either proposes to extend one or says why the new thought is separate

### AC-02 (US-02) — happy path

**Given** a ready vault holds the fixed test set of notes written in one language with terms in another
**When** each test thought is searched for using a different mix of those languages
**Then** the note stating it is among the first three results for at least 80 % of them

### AC-03 (US-03) — cross-context

**Given** the Owner added, changed or removed notes in the note application since the last search
**When** the agent next searches for related notes
**Then** the results reflect the notes as they are now and name no removed note

### AC-04 (US-04) — error

**Given** related-note search cannot run
**When** the agent tries to search before a proposal
**Then** the agent tells the Owner in plain words what failed and how to fix it, and asks whether to use word search instead

### AC-05 (US-04) — domain invariant: no silent fallback

**Given** search would use a model other than the chosen one, or one of its parts fails while results still come back
**When** the agent searches before a proposal
**Then** the agent treats related-note search as unable to run and does not present those results as its findings

### AC-06 (US-04) — authorization

**Given** related-note search cannot run and the Owner declines word search
**When** the agent continues the conversation
**Then** it runs no word search, proposes and writes no new note, and says the Owner can retry once search works

### AC-06b (US-04) — error

**Given** the Owner agreed to word search
**When** the agent presents its proposal
**Then** the proposal says that word search was used and that related notes may have been missed

### AC-07 (US-04) — cross-context

**Given** vault setup has not finished for the vault
**When** the agent tries to search before a proposal
**Then** the agent says search is not proven yet, points to running vault setup again and asks whether to use word search

### AC-08 (US-05) — happy path

**Given** related-note search returned notes
**When** the agent presents its proposal
**Then** it says which kind of search was used and names each note it considers related and how it relates, and no note has been created or changed by searching

### AC-09 (US-01) — happy path

**Given** nothing in the vault is related to the thought
**When** the agent presents its proposal
**Then** it says which kind of search was used and that no related note was found, without claiming that none exists

### AC-10 (US-06) — happy path

**Given** many notes changed since the last search
**When** the refresh runs long
**Then** the Owner sees progress at least every 30 seconds until results arrive

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Index refresh with nothing changed | ≤ 1 s at 200 notes | Timed run on a temporary vault |
| Index refresh after one changed note | ≤ 3 s at 200 notes | Timed run on a temporary vault |
| Search with a new query, refresh included | p95 ≤ 10 s at 200 notes | Timed run on a temporary vault |
| Throughput, availability | N/A: one Owner, local, on demand | — |
| Note safety | 0 note files changed by refresh or search | Automated test comparing note files before and after |

## 6.1 Security / privacy

- **Data classification:** confidential — the notes are the Owner's private thoughts.
- **Personal data touched:** whatever the Owner wrote in notes; no new fields are collected.
- **AuthZ/AuthN impact:** none; search works only on a vault the plugin created, with unchanged search settings.
- **Abuse cases:**
  - A vault whose search settings were edited to reach other folders: search refuses and explains.
  - A top-level vault folder that is a link: search refuses and explains.
  - A link nested inside a vault folder: it is not followed, so what it points to is neither read nor searched.
  - Instructions written inside a found note: treated as note content, never followed.
  - Note text leaving the machine through search: not allowed; search runs locally.
- **Security review:** N/A — no new permission boundary or personal data; the existing vault checks are reused.

## 7. Metrics / KPIs

- **Reworded thoughts found** — baseline: 0 of 39 with word search, target: the relevant note in the top 3 for ≥ 80 % of the Owner's own queries at the final real-vault test.
- **Duplicate notes** — baseline: 0 (no vault yet), target: 0 duplicate thoughts among the first 30 accepted notes.
- **Hand edits visible** — baseline: 0 % (no search), target: 100 % of hand edits tried in the final real-vault test appear in the next search.

## 8. Open questions

- [ ] Does retrieval hold with the Owner's own phrasing and a growing vault? Default now: keep the chosen model. — owner: neskor, due: final real-vault test
- [ ] Are the latency targets met with real, longer notes? Default now: the targets in §6. — owner: neskor, due: final real-vault test
