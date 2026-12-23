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
**Then** the vault carries its marker in an unfinished state, written before anything else, running setup again continues from there, the reason is reported whenever setup could catch the failure, and search does not accept the vault until it is ready, while notes can still be written after the Owner is warned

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
- [ ] A stop signal does not end a trial when `qmd` is a launcher with a child process, as in a bun install. Default now: the recommended npm install runs in one process and is unaffected. — owner: neskor, due: step 4 specify
- [ ] A `qmd` whose native database module cannot load passes the prerequisite check and fails only at the trial, possibly after the download. Default now: the check runs `qmd --version` only. — owner: neskor, due: step 4 specify

## Test plan

Levels: **unit** (pure logic or file content, no search tool), **integration** (a script against real temporary folders and the local search tool), **contract** (the shape of what a script hands to the skill, against [cli.md](./contracts/cli.md)), **e2e** (the whole setup run; "by hand" means in an agent host, because the skill's behaviour is instructions to an agent), **load** (timed runs). No UI surface is declared, so there are no UI levels.

### AC coverage

| AC | Test name | Level | Expected outcome |
|---|---|---|---|
| AC-01 | `new folder gets all areas and an unfinished marker` | integration | The five areas, marker and search settings exist; for a folder holding only the ignored items as well |
| AC-01 | `empty folder ends as a ready vault in one run` | e2e | Vault is ready; agreements exist; style profile has empty sections and a zero count |
| AC-02 | `trial marks the vault ready after proving the model` | integration | Ready, the chosen model is named, the sample is gone |
| AC-02 | `a failing search model leaves the vault not ready` | integration | Not ready, the failure is reported, the sample is gone |
| AC-02 | `full run ends ready with no sample left` | e2e | Ready only after the trial; no sample on disk or in the index |
| AC-03 | `vectors from another model are not accepted` | integration | Not ready; the message names the invariant "search uses the chosen model" |
| AC-04 | `check and plan change and download nothing` | integration | Folder is byte-identical; no model is fetched |
| AC-04 | `declined proposal leaves the folder untouched` (by hand) | e2e | Nothing created, changed or downloaded |
| AC-05 | `non-empty folder without a marker is refused` | integration | Refused with the reason, also when the only file is the note application's starter note; nothing changed |
| AC-06 | `enclosing vault is found for a nested path` | unit | The containing vault is identified, also for a path that does not exist yet |
| AC-06 | `folder inside a vault is refused` | integration | Refused, the containing vault is named, nothing changed |
| AC-07 | `repair adds only what is missing and keeps owner files` | integration | Healthy, incomplete, interrupted and moved vaults are repaired; notes, agreements and style profile are byte-identical |
| AC-07 | `edited settings are rewritten only after approval` | integration | Without approval nothing changes; with it only the settings are rewritten |
| AC-07 | `moved vault becomes ready again` | e2e | Trial passes; no owner file changed; no approval needed when nothing is to be changed |
| AC-08 | `marker is written unfinished before anything else` | integration | The unfinished marker exists even when the next write fails |
| AC-08 | `failed model download can be continued` | integration | Reason reported, vault stays unfinished, the next run continues |
| AC-08 | `killed trial is cleaned up by the next run` | integration | Vault is not ready after the kill; the leftover sample is removed by the next run |
| AC-09 | `missing prerequisite is named before any proposal` | integration | Each missing item is named with how to get it; folder unchanged; nothing installed |
| AC-10 | `search returns notes, maps and sources only` | integration | All three kinds appear; nothing from the system area or attachments does |
| AC-11 | `starting agreements state every rule` | unit | Each starting rule and the threshold of 10 accepted notes are present |
| AC-12 | `system files follow the conversation language` (by hand) | e2e | Agreements and style profile are in the language of the conversation; folder names stay English |
| AC-13 | `existing damaged agreements are never written` | integration | Empty or cut-off file is byte-identical and does not block ready; a missing one is reported as missing |
| AC-13 | `missing rules are named and a missing file is recreated` (by hand) | e2e | The missing rules are named; a missing file is created after approval |

### Edge cases / error paths

| Case | Level | Expected outcome |
|---|---|---|
| Relative path, a file, or a folder inside the plugin | integration | Refused, nothing changed |
| Marker unreadable or of an unknown format | integration | Refused, nothing changed |
| Settings edited, for example to run a command | integration | The search tool is not started |
| Settings file absent | integration | The search tool is not started |
| Environment points the search tool at other settings, index or models | integration | The redirection does not reach the search tool |
| Index unreadable or built with another model | integration | Reported as such; rebuilt only after approval |
| Agreements or style profile missing at the trial | integration | Not ready, the missing file is the reason |
| Trial sample not found by one of the searches | integration | Not ready, vault stays unfinished |
| Long silent download | integration | A progress or waiting notice still appears |
| Proposal declined on a ready vault with edited settings (by hand) | e2e | Nothing changes and the marker stays ready (owner decision, see [sync report](./contracts/api-sync-report.md)) |
| Each command's success and failure output | contract | Matches the agreed shape; a failure prints no result |
| Setup run in Claude Code and in Codex (by hand) | e2e | Passes in 2 of 2 hosts; a blocked step is reported as not ready |
| Nothing about the vault is stored outside it | integration | No record found outside the vault apart from the shared models |

### Test data and integration strategy

- Each test builds its own temporary folders; fixtures cover empty, ignored-only, non-empty, nested, healthy, incomplete and interrupted vaults. Cleanup is per test.
- Preservation is checked by comparing every file's content before and after.
- The success path, the wrong-model case and search scope use the real local search tool and real index files. A stand-in search tool is used only to provoke failures and to prove the tool was not started. It never proves "ready".
- Tests that need the real tool or its models are skipped when these are absent, and never start a download. A skipped run does not count as a pass for AC-02, AC-03 or AC-10.
- Model caches are isolated per suite but reuse the already downloaded models.

### NFR validation (load)

One user and one run at a time, on the Owner's machine.

- First run: 1 timed run on an empty folder with models cached; elapsed time without download ≤ 180 s.
- Repeat run: 3 consecutive runs on a healthy vault; each elapsed time ≤ 60 s.
- Visibility: 1 first run with an empty model cache, for the whole download; longest gap without progress or a waiting notice ≤ 60 s, and the size is stated before approval.

### CI placement

- The repository has no remote pipeline: the local check gate runs unit, contract and integration tests before every commit.
- Real-model tests run on the Owner's Mac before release; timed runs and by-hand runs happen once before release and again after the skill changes.

### Not testable within this feature

- AC-08 "other actions do not accept the vault until it is ready": no other action exists yet. This plan checks only the unfinished marker; the refusal is tested with search-before-create (roadmap step 4).
- AC-10: there is no search command yet, so the test searches the vault with the local search tool directly.
