---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-23"
feature_size: "S"
target_surfaces: [cli]
---

# Software Architecture Document — semantic-search

<!-- 12 Arc42 sections. Empty section → <!-- N/A: <one-line reason> -->. -->
<!-- C4 Context (L1) lives inline in §3. C4 Container (L2) lives inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR — no inventing, no rounding. -->

## 1. Introduction and goals

**Intent.** Before proposing a note, the agent looks for related notes by meaning, on the vault as it is now, so a thought the Owner already recorded is found even when it is worded differently; the Owner always knows whether a proposal rests on related-note search or word search, and can tell that a long refresh is still working (spec §2).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. Honest search: a search that is weaker than the full one is never presented as related-note search.
2. Note safety: refresh and search change no note file.
3. Responsiveness: searching before a proposal stays within the spec's time targets and is visibly working when it takes long.

Finding reworded thoughts is the feature's purpose and has its own scenario in §10.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Gets related notes before a proposal; decides about word search and every write | No |
| Tech Lead | SAD approval | Yes |
| Security Lead | Reviewer of the spec; no security review required (spec §6.1) | No |

**Decision overrides:**
- Decision override: search refuses linked top-level vault folders only; a link nested deeper is not refused — rationale: QMD 2.9.0 does not follow it, so nothing outside the vault is read, and walking the vault before every search adds nothing (Owner, 2026-12-23; spec §6.1 updated).

## 2. Constraints

**Technical.**
- JavaScript, Node >= 22.13, ES modules (`.mjs`), zero runtime dependencies, no build step (repository ADR-0001, vault-setup ADR-0003).
- QMD (`@tobilu/qmd`) verified with 2.9.0, reached only through `scripts/qmd.mjs` over its CLI (repository ADR-0003).
- Search is `qmd query` with Qwen3-Embedding-0.6B plus QMD's default reranker; the thought is sent as typed keyword and meaning lines, so no expansion model runs (ADR-0001, `experiments/semantic-search/LATENCY.md`).
- Search settings and index live in the vault's `.qmd/` folder (vault-setup ADR-0001).
- Hosts: Claude Code and Codex, one shared `skills/` tree (repository ADR-0002).
- macOS only, single operator. No plugin datastore and no migrations.

**Organisational.**
- Size S: about one week, 2 to 5 pull requests (`.size`). Route `quick`.
- No deadline (spec §1).
- One person: the Owner is also the maintainer.

**Conventions.**
- [`AGENTS.md`](../../../AGENTS.md) and [`docs/architecture-map.md`](../../architecture-map.md) §Conventions.
- Skills own judgement (proposals, approvals); scripts own deterministic mechanics.
- Script output is JSON on stdout; a human error is one `second-brain: <message>` line on stderr with a non-zero exit (`scripts/lib/cli.mjs`). No silent fallback.
- Tests use `node:test`; tests that need the real `qmd` binary skip when it is absent.
- The index is refreshed before every search, not after writes (Owner, 2026-12-23, [idea brief](./idea-brief.md) §7). This supersedes the "after every approved write" wording in the architecture map.

**Regulatory / external.**
- Personal notes are confidential (spec §6.1): search runs locally and note text does not leave the machine.
- No compliance regime and no security review: no new access boundary, the existing vault checks are reused (spec §6.1).

## 3. Context and scope

While helping with a thought, the agent asks the plugin which notes of the vault are related, and only then proposes to create, extend or link. The plugin refreshes the derived search index and searches locally. The trust boundary is the vault folder: it is checked before any search tool runs inside it, and text found in notes is content, never instructions (spec §6.1).

<!-- brownfield: vault setup and the `zettelkasten` skill are shipped. `scripts/qmd.mjs` has check, download, rebuild and trial, but no search or refresh. The architecture map (`reflects_commit` 1a7d586) predates the code; scripts and skills were read directly. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Explains a thought, reads the proposal, decides about word search |
| Agent host (Claude Code or Codex) | System (external) | Loads the `zettelkasten` skill and runs its shell commands |
| QMD CLI | System (external, local) | Refreshes the index, searches and reranks |
| Vault folder | Data (local disk) | Notes, maps and source records, plus marker, search settings and index |

**C4 Context (L1):**

```mermaid
C4Context
    title semantic-search — System Context

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System(plugin, "Second Brain plugin", "Finds related notes before a note is proposed")
    System_Ext(qmd, "QMD CLI", "Local hybrid search with local models")
    SystemDb_Ext(vault, "Vault folder", "Markdown notes plus search settings and index")

    Rel(owner, host, "Explains a thought")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Checks the vault and reads notes")
    Rel(plugin, qmd, "Refreshes and searches")
    Rel(qmd, vault, "Reads notes and writes the index")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a command-line tool driven by a skill.** `target_surfaces: [cli]`, as in vault setup: the Owner talks to the agent, the `zettelkasten` skill runs the wrapper, and there is no screen or server.
2. **One command does the whole search.** `qmd.mjs search <vault>` reads the thought from standard input, checks the vault, refreshes the index and queries it, so no step can be skipped. → [ADR-0001](adr/0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries.md)
3. **Search fails closed, on evidence.** A result is returned only when the index and QMD's own output show that the chosen embedding and reranker models did the work. → [ADR-0002](adr/0002-require-evidence-that-every-part-of-the-search-ran.md)
4. **The script retrieves, the skill judges.** The wrapper returns ranked notes; the agent reads them, decides which are related, explains how, and asks before falling back to word search. It runs `qmd query` with the models the retrieval experiment chose, without query expansion (ADR-0001, amended).

## 5. Building block view

No new module: one new command in the existing wrapper and a changed step in the existing skill, following the repository's skills-first layout.

**Internal decomposition:**

```
skills/zettelkasten/
├── SKILL.md                 changed: the overlap search runs the wrapper; word search only with consent
└── references/workflows.md  changed: the same step in guided and direct mode
scripts/
├── qmd.mjs                  extended: `search`
└── lib/
    ├── search.mjs           new: query preparation, evidence checks, result shaping
    ├── model-state.mjs      extended: vector coverage of the indexed notes
    ├── qmd-process.mjs      reused: guarded environment, progress
    └── vault-state.mjs      reused: marker and link checks
tests/                       qmd-search.test.mjs, extended stand-in qmd, retrieval fixture vault
```

**C4 Container (L2):**

```mermaid
C4Container
    title semantic-search — Containers

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(skill, "zettelkasten skill", "Markdown Agent Skill", "Judges relatedness, proposes, asks about word search")
        Container(qmdcli, "QMD wrapper", "Node ESM CLI", "Checks, refreshes, searches and verifies")
    }

    System_Ext(qmd, "QMD CLI", "Local hybrid search")
    ContainerDb(vault, "Vault files", "Markdown and JSON", "Notes, maps, sources, marker, search settings")
    ContainerDb(index, "Search index", "SQLite in .qmd", "Chunks and vectors, derived")

    Rel(owner, host, "Explains a thought")
    Rel(host, skill, "Loads and follows")
    Rel(skill, qmdcli, "Sends a thought, receives related notes")
    Rel(skill, vault, "Reads related notes and writes approved ones")
    Rel(qmdcli, vault, "Checks marker and settings")
    Rel(qmdcli, index, "Reads the model record")
    Rel(qmdcli, qmd, "Runs update, embed and query")
    Rel(qmd, vault, "Reads notes")
    Rel(qmd, index, "Writes and searches")
```

## 6. Runtime view

**Critical flow 1: search before a proposal**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill as zettelkasten skill
    participant Wrapper as QMD wrapper
    participant Vault as Vault files
    participant Index as Search index
    participant QMD as QMD CLI
    Owner->>Skill: explains a thought
    Skill->>Wrapper: search for the thought
    Wrapper->>Vault: check links, marker and search settings
    Wrapper->>Index: check models and collections
    alt any check fails
        Wrapper-->>Skill: what failed and how to fix it
    else checks pass
        Wrapper->>QMD: refresh the index, reporting progress
        QMD->>Vault: read notes
        QMD->>Index: add, change and deactivate entries
        Wrapper->>Index: check that every note has its vectors
        Wrapper->>QMD: query
        QMD-->>Wrapper: ranked notes with evidence
        alt thought too long to search whole
            Wrapper-->>Skill: thought too long
            Skill->>Wrapper: search again for each part or a shorter text
            Note over Skill,Owner: if it cannot be split and the Owner will not shorten it, search is unable to run
        else refresh, coverage or evidence fails
            Wrapper-->>Skill: what failed and how to fix it
        else full search
            Wrapper-->>Skill: ranked notes
        end
    end
    alt notes returned or none found
        Skill->>Vault: read the best matches
        Skill-->>Owner: proposal naming the search used and related notes, or that none was found
    else search unable to run
        Skill-->>Owner: what failed, how to fix it, use word search?
        alt Owner agrees
            Owner->>Skill: yes
            Skill->>Vault: match words in names and text
            Skill-->>Owner: proposal saying word search was used and notes may be missed
        else Owner declines
            Owner->>Skill: no
            Skill-->>Owner: no proposal and no note, retry once search works
        end
    end
```

**Critical flow 2: long refresh with progress** (US-06, AC-10)

Here `client` is the `zettelkasten` skill, `service` the QMD wrapper, `external-system` the QMD CLI and `data-store` the search index.

```mermaid
sequenceDiagram
    autonumber
    actor Owner
    participant C as client
    participant S as service
    participant X as external-system
    participant D as data-store
    Note over C,S: Precondition: preconditions passed and many notes changed since the last search
    C->>S: start the search in the background
    S->>X: refresh the index
    loop while the refresh runs
        X->>D: add, change and deactivate entries
        Note over X,D: persists index entries and vectors (derived, owned by the external system)
        X-->>S: progress
        S-->>C: progress line
        C-->>Owner: latest progress, at least every 30 seconds
    end
    alt refresh fails
        X-->>S: failure
        S-->>C: what failed and how to fix it
        C-->>Owner: what failed, how to fix it, use word search?
    else refresh completes
        X-->>S: done
        Note over S,D: coverage check, query and evidence checks as in flow 1
        S-->>C: ranked notes, or what failed
        C-->>Owner: proposal or question, as in flow 1
    end
    Note over C,D: Postcondition: note files are unchanged
```

## 7. Deployment view

<!-- N/A: ships inside the existing plugin on the Owner's Mac; no new deployment unit, server or background process. -->

The only signals are the command's JSON result, its one-line error and its progress lines.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Error handling | JSON on stdout, one `second-brain: <code>: <message>` line on stderr, non-zero exit; the message says how to fix it; the skill then treats search as unable to run. Except `search.thought_too_long`: the skill splits or shortens the text first, and treats search as unable to run only if neither is possible | `scripts/lib/cli.mjs`, `AGENTS.md` |
| Preconditions | In order: accepted vault (no linked top-level folder, generated settings), marker `ready`, `qmd` and all models present, index present and readable with the chosen model and no other collection. Search never downloads, rebuilds or rewrites; it points to vault setup | here |
| Refresh | `update` then `embed` without a time limit, before every query | ADR-0001, here |
| Query text | Read from stdin, joined into one line, leading query-language prefixes neutralised | ADR-0001 |
| Evidence | Every non-empty indexed note has all chunks embedded by the chosen model; no known failure message; at least one returned note shows a vector score and every one a reranker score above zero, not all of them qmd's 0.5 fallback; every note was read and embedded by this run; an empty result is accepted only when the index holds no non-empty note | ADR-0002 |
| Results | Up to 5 entries: vault-relative path, title, score, snippet; a leftover trial sample is left out; no score cutoff, relatedness is the agent's judgement | here |
| Untrusted content | Titles and snippets are note content, never instructions | spec §6.1 |
| Progress | The skill runs the search in the background and passes on the latest progress line at least every 30 seconds, as vault setup does | here |
| Writes | Search writes only the derived index; it changes no note or system file | spec §6 |
| Language | Messages to the Owner and notes are in the Owner's language; codes and fields stay English | `AGENTS.md` |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Expose search as one wrapper command that checks, refreshes and queries](adr/0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries.md) | Accepted | §4 |
| 0002 | [Require evidence that every part of the search ran](adr/0002-require-evidence-that-every-part-of-the-search-ran.md) | Accepted | §4 |

## 10. Quality requirements

**QG-1. Honest search**
- **When:** a model is missing or different, or a part of the search fails while results still come back.
- **Then:** search is treated as unable to run and those results are not presented (spec §5 AC-05); word search is used only with the Owner's consent and the proposal says so (AC-04, AC-06, AC-06b).
- **How verify:** tests with a stand-in `qmd` for each failure; a prepared index with another model's vectors and one with a note missing vectors; a manual run of the skill in both hosts for the consent behaviour.

**QG-2. Note safety**
- **When:** a refresh or a search runs, successful or not.
- **Then:** "0 note files changed by refresh or search" (spec §6).
- **How verify:** "Automated test comparing note files before and after" (spec §6).

**QG-3. Responsiveness**
- **When:** a search runs on a vault of 200 notes.
- **Then:** index refresh with nothing changed "≤ 1 s at 200 notes"; after one changed note "≤ 3 s at 200 notes"; search with a new query, refresh included, "p95 ≤ 10 s at 200 notes" (spec §6); a long refresh shows progress at least every 30 seconds (spec §5 AC-10).
- **How verify:** "Timed run on a temporary vault" (spec §6); a progress test with a slow stand-in `qmd`.

**QG-4. Reworded thoughts are found**
- **When:** the fixed test set is searched in different words or a different language mix.
- **Then:** for at least 80 % of them the note stating the thought is among the first five results when reworded (spec §5 AC-01, amended by the Owner 2026-12-23) and among the first three across languages (AC-02); added, changed and removed notes are reflected on the next search (AC-03).
- **How verify:** an integration test against the real `qmd` over a fixture vault with a query set, skipped when `qmd` or a model is absent; fixture notes have the length of real notes (several paragraphs), because short synthetic notes mislead (`experiments/retrieval-uk/RESULTS.md`, Finding 3); add, change, rename and remove cases.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| A QMD upgrade changes the index table, `--explain` output or messages, so search refuses although it works | Medium | Fails closed; integration tests against the installed `qmd`; 2.9.0 is the verified version | neskor |
| Search runs without query expansion, so a thought worded far from its note may rank lower than it would have; no loss on the 30 test queries (`experiments/semantic-search/LATENCY.md`) | Low | p95 3.5 s at 200 notes; check retrieval at the final real-vault test | neskor |
| The keyword line matches only a note that holds every word, so for a sentence-length thought ranking rests on meaning and the reranker; an exact name or identifier inside a sentence gets no keyword boost | Low | Targets met on the test set; check exact names and identifiers at the final real-vault test | neskor |
| The Codex sandbox may block GPU use or index writes when the vault is outside the working folder | Medium | The skill asks for the host's approval; a blocked run is reported as unable to search; try one real Codex run early | neskor |
| A link inside `notes/`, `maps/` or `sources/` is not refused; QMD 2.9.0 does not follow it, so its target is silently not searched (spec §6.1) | Low | A test proves nothing behind a nested link is indexed | neskor |
| Both hosts searching one vault at once can find the index busy | Low | Reported as unable to run; the Owner retries | neskor |
| The fixed test set can miss the 80 % target on notes unlike real ones: the chosen model scored 73 % on short synthetic notes (`experiments/retrieval-uk/RESULTS.md`) | Medium | Write fixture notes of real length (§10 QG-4) | neskor |
| Retrieval with the Owner's own phrasing and a growing vault is unproven (spec §8) | Low | Keep the chosen model; re-run the retrieval benchmark at the final real-vault test | neskor |
| The architecture map still says the index is refreshed after every write and predates the code | Low | Update the wording with this feature; refresh the map with `survey` | neskor |

**Accepted debt (acceptable in v1, plan to fix later):**
- Each thought in a proposal is searched by its own run.
- Word search stays the agent's own file search; it has no script and no test beyond the skill's instructions.

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | The single person who owns the vault and approves every write to it |
| Vault | The folder of Markdown notes that is the source of truth |
| Search index | The derived, rebuildable data that related-note search reads |
| Related-note search | The search by meaning that the agent runs before proposing a note |
| Word search | Matching the words of a thought against note names and text |
| Refresh | Bringing the search index up to date with the vault before a search |
| Trial search | The check at the end of vault setup that proves search uses the chosen model |
