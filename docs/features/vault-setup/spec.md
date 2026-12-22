---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead"]
updated_at: "2026-12-22"
feature_size: "S"
---

# Spec — vault-setup

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Inputs used:** [idea brief](../../idea-brief.md) §3, §5–§7; [roadmap](../../roadmap.md) step 3; [architecture map](../../architecture-map.md); [retrieval experiment](../../../experiments/retrieval-uk/RESULTS.md); base skill `obsidian-zettelkasten` (note conventions, style calibration, workflows); owner answers of 2026-12-22.

## 1. Context

The Owner is starting a new personal Zettelkasten and has no vault yet. Before the first note, the vault needs a layout, written agreements and working semantic search. Done by hand, this is easy to get wrong in a way nobody notices: search can silently use a different model from the chosen one and simply return weaker results.

No deadline drives the timing. Vault setup is the first roadmap step with no open decision in front of it, and search-before-create (step 4) depends on it.

The committed approach: one vault setup action that creates or repairs a vault in the folder the Owner chooses (the current one, or a new one to be created), and reports success only after a trial search has proven that the chosen multilingual model (recorded in the roadmap's decisions) is the one in use.

Carried to design as risks: the action must act on the folder the Owner chose and never on the plugin's own; search may be weaker while the vault holds only a few short notes; where the search index lives must not break the rule that nothing about a vault is remembered outside it (downloaded models are shared by the whole machine).

## 2. Goals

- The Owner gets from an empty folder to a vault ready for the first note in one guided run.
- A vault reported as ready really searches with the chosen model.
- Running setup again is always safe and is the way to repair a vault.

## 3. Non-goals

- Adopting an existing third-party vault — deferred by the idea brief until the plugin proves itself.
- Creating or processing notes — roadmap steps 2 and 8.
- Keeping search fresh after later writes — roadmap step 4.
- Installing missing software or changing note application settings — the Owner stays in control of the machine.

## 4. User stories

### US-01: Set up a new vault
**As a** Owner
**I want** to turn an empty folder into a vault
**So that** I can start writing notes without assembling the structure myself

### US-02: Trust that search works
**As a** Owner
**I want** setup to prove which search model is in use
**So that** related thoughts are not silently missed

### US-03: Approve before anything is written
**As a** Owner
**I want** to see what setup will create or change before it happens
**So that** nothing appears on my disk without my agreement

### US-04: Repair a vault
**As a** Owner
**I want** to run setup again on my vault
**So that** an interrupted, moved or incomplete vault works again without losing my files

### US-05: Learn what is missing
**As a** Owner
**I want** to be told which prerequisite is absent and how to get it
**So that** I can fix it myself and continue

### US-06: Keep notes separate from system files
**As a** Owner
**I want** search to return my thoughts and not the vault's own rules
**So that** suggestions stay meaningful, especially in a young vault

## 5. Acceptance criteria

### AC-01 (US-01) — happy path
**Given** the Owner has chosen an empty or not yet existing folder; only the .DS_Store file, the .obsidian settings folder and a .git folder are ignored, and any visible file, even the note application's starter note, means the folder is not empty
**When** the Owner runs vault setup and approves the proposal
**Then** the vault holds areas named notes, maps, sources and attachments, plus a system area named _system (these names are the same in every language) with the vault agreements, the style profile and the vault marker, and the Owner is told it is ready; a new style profile has empty sections and a count of zero accepted notes, with no questionnaire

### AC-02 (US-02) — happy path
**Given** the vault structure has been created
**When** setup runs the trial search
**Then** the Owner is told the vault is ready only if a search using every model that a later search needs finds a temporary sample text and the trial proves that the chosen model served it; a failure of any of those models means not ready, and the sample is removed afterwards

### AC-03 (US-02) — domain invariant violation
**Given** the chosen model cannot be proven to be the one in use
**When** setup finishes its checks
**Then** setup reports failure, names the invariant "search uses the chosen model" in plain language and does not present the vault as ready

### AC-04 (US-03) — authorization
**Given** setup has shown its proposal
**When** the Owner does not approve it
**Then** nothing is created, changed or downloaded

### AC-05 (US-01) — error
**Given** a folder that has other content and no vault marker
**When** the Owner runs vault setup there
**Then** setup refuses, explains why and changes nothing

### AC-06 (US-01) — domain invariant violation
**Given** the chosen folder lies inside a vault that carries the plugin's vault marker
**When** the Owner runs vault setup on it
**Then** setup refuses and names the vault that already contains the folder

### AC-07 (US-04) — happy path
**Given** a vault with a marker, whether healthy, incomplete, interrupted or moved
**When** the Owner runs vault setup again
**Then** setup adds or reconnects only what is missing or wrong, changes no note, agreement or style profile, rewrites only the search settings and index that the plugin itself created (settings the Owner edited by hand only after the proposal has shown that change), and repeats the trial search; a proposal and approval are needed only when something would be created, rewritten or downloaded, otherwise the checks run at once

### AC-08 (US-04) — error
**Given** setup is interrupted or a model download fails
**When** the Owner looks at the result
**Then** the vault carries its marker in an unfinished state, written before anything else, running setup again continues from there, the reason is reported whenever setup could catch the failure, and other actions do not accept the vault until it is ready

### AC-09 (US-05) — cross-context
**Given** the search tool or another prerequisite on the machine is missing
**When** the Owner runs vault setup
**Then** setup checks this before showing any proposal, names what is missing and how to get it, leaves the folder unchanged, installs nothing and does not claim success

### AC-10 (US-06) — domain invariant
**Given** a ready vault
**When** a search is run over it
**Then** notes, maps and source records can all appear among the results, and attachments and files from the system area never do

### AC-11 (US-01) — happy path
**Given** setup has created a vault
**When** the Owner opens the vault agreements
**Then** they state that the Owner explains a thought first by default, that every write needs an approved short proposal, that direct authoring is allowed only after 10 accepted notes grounded in the Owner's own explanations, and that each note carries at least an identifier, a type and a status

### AC-12 (US-01) — happy path
**Given** the Owner talks to the agent in a particular language
**When** setup creates the vault agreements and the style profile
**Then** both are written in that language, and no language is fixed in advance by the plugin

### AC-13 (US-04) — error
**Given** a vault whose existing agreements file is empty, cut off or lacks some of the starting rules
**When** the Owner runs vault setup again
**Then** setup leaves the file unchanged, names what is missing compared with the starting rules, and this alone does not stop the vault from being ready; a missing agreements file is created anew after approval, in the language of the current conversation

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Duration, first run, excluding download | ≤ 180 s | timed run on the Owner's machine |
| Duration, repeat run on a healthy vault | ≤ 60 s | timed run on the Owner's machine |
| Preservation | 0 notes, agreements or style profiles changed or removed; 0 files removed | file comparison before and after in tests |
| Visibility | size of the download stated before approval; ≤ 60 s without progress or a waiting notice | timed manual check |
| Hosts | setup passes in 2 of 2 hosts: Claude Code and Codex | one run in each |
| Self-containment | 0 records about a particular vault kept outside it (downloaded models are shared) | file check after setup |

## 6.1 Security / privacy

- **Data classification:** confidential — personal notes.
- **Personal data touched:** none added by setup; the vault may later hold personal observations.
- **AuthZ/AuthN impact:** none; the only control is the Owner's approval.
- **Abuse cases:**
  - wrong folder: refused unless empty or marked as a vault;
  - accidental overwrite: notes, agreements and the style profile are never changed; only the plugin's own search settings and index may be rewritten;
  - note content leaving the machine: search runs locally.
- **Security review:** N/A — single local user, no new access boundary.

## 7. Metrics / KPIs

- **Runs needed to reach a ready vault** — baseline: none (no vault), target: 1 on the Owner's first vault.
- **False "ready" reports** — baseline: none (no vault), target: 0 within 60 days.
- **Manual fixes to vault structure or search settings** — baseline: none (no vault), target: 0 within 60 days.

## 8. Open questions

- [ ] How is the chosen model proven on a vault with no notes? Default now: index a temporary sample and prove the model for both the indexing and the trial query. — owner: neskor, due: before sdd:design
- [ ] Searches through the plugin check the model on each call; how is a mismatch from runs outside the plugin detected? Default now: repeating setup detects it. — owner: neskor, due: step 4 specify
- [ ] How large is the first download really? Default now: state about 2.9 GB. — owner: neskor, due: before sdd:tasks
