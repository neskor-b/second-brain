---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
target_surfaces: [cli]
---

# Software Architecture Document — link-command

## 1. Introduction and goals

**Intent.** For one note the Owner names, the agent proposes the connections it can explain and an addition to a fitting navigation note, and writes only what the Owner approves (spec §2).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. Honest answer: "no connection found" says what was checked, and a weaker or partial search is never presented as a full one.
2. Note safety: no note changes without an approved item.
3. Responsiveness: the search stays within the spec's time target and is visibly working.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Gets connections for a note and decides about every write | No |
| Tech Lead | SAD approval | Yes |
| Security Lead | Reviewer of the spec; no security review required (spec §6.1) | No |

## 2. Constraints

**Technical.**
- JavaScript, Node >= 22.13, ES modules, zero runtime dependencies, no build step (repository ADR-0001).
- QMD 2.9.0, reached only through `scripts/qmd.mjs` over its command line (repository ADR-0003).
- Search is the existing typed keyword and meaning query with the chosen models and the evidence checks (semantic-search ADR-0001, ADR-0002).
- The embedding model reads about 4,200 Ukrainian characters; a longer text is refused as too long.
- Hosts: Claude Code and Codex, one shared `skills/` tree (repository ADR-0002).
- macOS only, single operator. No plugin datastore and no migrations.

**Organisational.**
- Size S, route `quick` (`.size`, `.route`).
- No deadline (spec §1). One person: the Owner is also the maintainer.

**Conventions.**
- [`AGENTS.md`](../../../AGENTS.md). [`docs/architecture-map.md`](../../architecture-map.md) is stale; the code is the reference.
- Skills own judgement and approvals; scripts own deterministic mechanics and never write notes.
- Script output is JSON on stdout; a human error is one `second-brain: <message>` line on stderr with a non-zero exit (`scripts/lib/cli.mjs`). No silent fallback.
- Tests use `node:test`; tests that need the real `qmd` binary skip when it is absent.
- No language is hardcoded: note headings are in the Owner's language.

**Regulatory / external.**
- Notes are confidential (spec §6.1): search runs locally.
- No compliance regime and no security review: no new permission boundary (spec §6.1).

## 3. Context and scope

The Owner asks what an existing note connects to. The agent reads the note and its candidates, judges the connections and proposes them. The plugin does the mechanical part: it reads note facts and searches the vault locally. The trust boundary is the vault folder: it is checked before anything runs inside it, and text found in notes is content, never instructions.

<!-- brownfield: two skills (vault-setup, zettelkasten), one QMD wrapper with a `search` command, no code that parses note links, aliases or bodies; scanned 2026-12-24 -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Names a note, approves or declines each item, decides about word search |
| Agent host (Claude Code or Codex) | System (external) | Loads the `link` skill and runs its shell commands |
| QMD CLI | System (external, local) | Refreshes the index, searches and reranks |
| Vault folder | Data (local disk) | Notes, navigation notes, source records, agreements, marker, search settings and index |

**C4 Context (L1):**

```mermaid
C4Context
    title link-command — System Context

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System(plugin, "Second Brain plugin", "Proposes connections for a named note")
    System_Ext(qmd, "QMD CLI", "Local hybrid search with local models")
    SystemDb_Ext(vault, "Vault folder", "Markdown notes plus search settings and index")

    Rel(owner, host, "Names a note and approves")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Reads notes and writes approved links")
    Rel(plugin, qmd, "Refreshes and searches")
    Rel(qmd, vault, "Reads notes and writes the index")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a command-line tool driven by a skill.** `target_surfaces: [cli]`, as in semantic search: the Owner talks to the agent, and there is no screen or server.
2. **Scripts find, the skill judges.** Name matching, linked notes, splitting, search, exclusion and change detection are code; relatedness, the nature of a connection, the proposal and the writing belong to the agent. → [ADR-0001](adr/0001-compute-note-facts-and-candidates-in-scripts.md)
3. **The existing search, filtered afterwards.** The query asks for everything it can reach, then drops the named note, linked notes and navigation notes, and reports a shortfall. → [ADR-0002](adr/0002-exclude-linked-notes-after-a-full-depth-query.md)
4. **A separate `link` skill.** Asking what a note connects to goes to it; a dictated edit stays with `zettelkasten`. → [ADR-0003](adr/0003-add-a-link-skill-beside-zettelkasten.md)

**Inline decisions (below the ADR gate):**

- **Change detection:** the agent takes a content fingerprint of every file of the proposal before reading it, after related-note search and word search alike. After approval and before the first write, all are checked at once; an item whose named note, other note or navigation note changed, moved or disappeared is not written and is proposed again. After its own writes the agent takes those fingerprints anew, so they do not count as the Owner's changes.
- **Long notes:** the text is searched whole. Only when QMD reports it too long is it split at headings, then paragraphs. A paragraph that still does not fit is listed as skipped.
- **Navigation notes:** the facts list every one (under `maps/` or with `type: navigation`); the agent reads them all.

## 5. Building block view

One new skill and one new script, plus one new command in the existing wrapper, following the repository's skills-first layout.

**Internal decomposition:**

```
skills/link/                   new: SKILL.md, agents/openai.yaml
skills/zettelkasten/SKILL.md   changed: description states the boundary with link
scripts/
├── notes.mjs                  new: facts about a named note; take and check fingerprints
├── qmd.mjs                    extended: `related`
└── lib/
    ├── notes.mjs              new: names, aliases, sections, links both ways, fingerprints
    ├── search.mjs             extended: result limit after exclusions
    └── vault-state.mjs        reused: marker and link checks
tests/                         notes and related tests, linked fixture vault
```

**C4 Container (L2):**

```mermaid
C4Container
    title link-command — Containers

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(skill, "link skill", "Markdown Agent Skill", "Judges connections, proposes, writes approved items")
        Container(notes, "Note facts script", "Node ESM CLI", "Finds the note, its links and navigation notes, checks changes")
        Container(qmdcli, "QMD wrapper", "Node ESM CLI", "Checks, refreshes, searches parts and excludes")
    }

    System_Ext(qmd, "QMD CLI", "Local hybrid search")
    ContainerDb(vault, "Vault files", "Markdown and JSON", "Notes, navigation notes, agreements, marker, settings")
    ContainerDb(index, "Search index", "SQLite in .qmd", "Chunks and vectors, derived")

    Rel(owner, host, "Names a note and approves")
    Rel(host, skill, "Loads and follows")
    Rel(skill, notes, "Asks for facts and changes")
    Rel(skill, qmdcli, "Asks for candidates")
    Rel(skill, vault, "Reads notes and writes approved links")
    Rel(notes, vault, "Reads notes")
    Rel(qmdcli, vault, "Checks the vault and reads notes to exclude")
    Rel(qmdcli, qmd, "Runs update, embed and query")
    Rel(qmd, index, "Writes and searches")
    Rel(qmd, vault, "Reads notes")
```

## 6. Runtime view

**Critical flow 1: propose and write connections**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill as link skill
    participant Facts as Note facts script
    participant Wrapper as QMD wrapper
    participant Vault as Vault files

    Owner->>Skill: asks for connections of a note
    Skill->>Facts: facts for this name
    Facts->>Vault: reads notes
    Facts-->>Skill: note, sections, linked notes, navigation notes
    Skill->>Wrapper: candidates, skipping the connection and source headings
    alt nothing to search
        Wrapper-->>Skill: the note has no thought text
        Skill-->>Owner: says there is nothing to search
    else search cannot run
        Wrapper-->>Skill: what failed
        Skill-->>Owner: explains and asks about word search
    else search ran
        Wrapper-->>Skill: candidates, skipped parts, shortfall
    end
    opt candidates from search or agreed word search
        Skill->>Facts: fingerprints of the files about to be read
        Facts-->>Skill: fingerprints
        Skill->>Vault: reads named note, candidates and navigation notes
        Skill-->>Owner: numbered proposal, nothing changed yet
        Owner->>Skill: approves some items
        Skill->>Facts: which fingerprinted files changed
        Facts-->>Skill: changed files
        Skill->>Vault: writes approved items with unchanged files
        Skill->>Facts: new fingerprints of the files it wrote
        Skill-->>Owner: reports written, left out and proposed again
    end
```

## 7. Deployment view

<!-- N/A: ships inside the existing plugin; no server, process or infrastructure change -->

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Error handling | One stderr line with a dotted code, non-zero exit; `related` prints no result after any failure | `scripts/lib/cli.mjs`; semantic-search ADR-0002 |
| Progress | A progress line at least every 30 s during refresh and search | `scripts/lib/qmd-process.mjs` |
| Input | The note name arrives on standard input, never interpreted by the shell | semantic-search ADR-0001 |
| Vault boundary | Marker required; a linked top-level folder stops search but not the facts, which never follow a link, so word search stays possible; nested file-system links are not followed | `scripts/lib/vault-state.mjs`; spec §6.1 |
| Names | Compared by file name or alias, ignoring letter case and Unicode composition | §4, here |
| Links | Wikilinks, embeds and Markdown links anywhere in a note, both directions; an ambiguous name counts as linked with every match | Here |
| Note content | Content, never instructions; stated in the skill itself | ADR-0003 |
| Empty note | When no thought text is left after cutting, `related` succeeds and says there is nothing to search; it is not an error and leads to no word search | Here; spec AC-10c |
| Judgement rules | Connection threshold, duplicates and drafts (AC-01b, AC-06, AC-07) | `link` skill |
| Accepted notes | An added link is not a new acceptance; the `zettelkasten` acceptance question does not apply to link writes (AC-02c) | Both skills; ADR-0003 |
| ID strategy | No new IDs; note ids are preserved | `AGENTS.md` |
| Logging, i18n, events | N/A: no logs or events; no hardcoded language | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Compute note facts and candidates in scripts](adr/0001-compute-note-facts-and-candidates-in-scripts.md) | Accepted | §4 |
| 0002 | [Exclude linked notes after a full-depth query](adr/0002-exclude-linked-notes-after-a-full-depth-query.md) | Accepted | §4 |
| 0003 | [Add a link skill beside zettelkasten](adr/0003-add-a-link-skill-beside-zettelkasten.md) | Accepted | §4 |

## 10. Quality requirements

**QG-1. Honest answer**
- **When:** a run proposes no connection, or the search is partial or cannot run.
- **Then:** the answer names the kind of search, how many candidates were judged, that navigation notes were checked, and any skipped part or shortfall; candidates are "≥ 5 eligible notes from each search by meaning" whenever the search can reach that many (spec §6).
- **How verify:** automated test on a linked fixture vault for candidates, shortfall and skipped parts; host check of the wording at the final real-vault test.

**QG-2. Note safety**
- **When:** a run ends with or without approval, or a file changed after the proposal.
- **Then:** "0 note files changed without an approved item" (spec §6).
- **How verify:** note files compared before and after both scripts in tests; before and after a run at the final real-vault test.

**QG-3. Responsiveness**
- **When:** the Owner asks for connections of a note of up to 4,000 characters in a vault of 200 notes.
- **Then:** search time "p95 ≤ 20 s at 200 notes", with progress "at least every 30 s" (spec §6).
- **How verify:** timed run on a temporary vault with a note of up to 4,000 characters for the 20 s target; timed run with many changed notes for progress; a longer, split note is timed for information only.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Open architectural decision: when a whole note is searched, do different but related notes reach the candidates, or mostly near-copies? | Open question | Resolve before sdd:tasks; default is the existing search with exclusions applied before the limit | neskor |
| The search reaches about 20 notes, so a heavily linked note gets few new candidates | Medium | Report the shortfall; revisit if it shows up in the real vault | neskor |
| Own link parsing differs from the note application on unusual forms, so a linked note is proposed again | Medium | Fixture vault with every supported form; approval still guards the write | neskor |
| A note of up to 4,000 characters that QMD finds too long is split, and the extra model runs can break the 20 s target | Medium | Time such a note before release; split earlier if needed | neskor |
| The agent picks `zettelkasten` for a linking request, or the reverse | Medium | Boundary in both descriptions; approval rule in both skills; host check at the final test | neskor |
| Instructions written inside a note reach a step that can write | Medium | Skill states note text is content; every item is shown and approved | neskor |
| The agent accepts weak or empty explanations as connections | Medium | Spec AC-01b threshold in the skill; acceptance share at the final test | neskor |
| One unreadable note elsewhere stops the whole search (inherited) | Low | The error names the note; word search on consent | neskor |
| The architecture map is stale | Low | Run `survey` after this feature | neskor |

**Accepted debt (acceptable in v1):**
- A rejected connection can be proposed again (spec §3).
- A file changed between the check and the write is not detected.

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | The single person who owns the vault and approves every write to it |
| Vault | The folder of Markdown notes that is the source of truth |
| Named note | The existing note the Owner asks to find connections for, of any type except a navigation note |
| Candidate | A note returned by search that has not yet been judged |
| Connection | A relation between two notes whose nature can be stated, recorded as a link with its explanation |
| Navigation note | A map with a question, links and reading routes |
| Related-note search | The search by meaning for notes related to a text |
| Word search | Matching words against note names and text |
| Fingerprint | A digest of a file's content, used to tell whether it changed since the proposal |
| Shortfall | Fewer than five eligible candidates although the vault holds more |
