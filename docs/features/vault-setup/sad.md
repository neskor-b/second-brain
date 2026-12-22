---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead"]
updated_at: "2026-12-22"
feature_size: "S"
target_surfaces: [cli]
---

# Software Architecture Document — vault-setup

<!-- 12 Arc42 sections. Empty section → <!-- N/A: <one-line reason> -->. -->
<!-- C4 Context (L1) lives inline in §3. C4 Container (L2) lives inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR — no inventing, no rounding. -->

## 1. Introduction and goals

**Intent.** Vault setup takes the Owner from an empty folder to a vault ready for the first note in one guided run, reports it ready only after a trial search has proven that the chosen multilingual embedding model (the model that turns text into search vectors) served it, and is always safe to run again as the way to repair a vault (spec §2).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. Trustworthy "ready": a vault reported as ready really searches with the chosen model.
2. Preservation: running setup never changes or removes a note, an agreement, the style profile or any other file of the Owner.
3. Self-containment: everything known about a particular vault lives inside that vault.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Sets up and repairs the vault; approves every write | No |
| Tech Lead | SAD approval | Yes |

**Decision overrides:**
- Decision override: the trial script writes a temporary sample into `notes/` — rationale: the proof has to run on an indexed folder; the file is the plugin's own and is removed at once (ADR-0002).
- Decision override: agreements and style profile are written in the conversation language, not fixed to Ukrainian — rationale: the Owner's later decision (spec §5 AC-12, `docs/roadmap.md` §Decisions so far) supersedes `AGENTS.md` and the architecture map.

## 2. Constraints

**Technical.**
- JavaScript, Node >= 22 (>= 22.13 for this feature, ADR-0003), ES modules (`.mjs`), zero runtime dependencies, no build step (ADR-0001).
- QMD (`@tobilu/qmd`) verified with 2.9.0, reached only through plugin-owned scripts over its CLI (ADR-0003).
- Embedding model Qwen3-Embedding-0.6B plus QMD's default reranker and query-expansion models (`experiments/retrieval-uk/RESULTS.md`).
- Hosts: Claude Code and Codex (`codex-cli` 0.172.0), one shared `skills/` tree (ADR-0002).
- macOS only, single operator.
- No plugin datastore and no migrations; the vault's Markdown files are the source of truth and the search index is derived.

**Organisational.**
- Size S: about one week, 2 to 5 pull requests (`.size`). Route `quick`.
- No deadline (spec §1).
- One person: the Owner is also the maintainer.

**Conventions.**
- [`AGENTS.md`](../../../AGENTS.md) and [`docs/architecture-map.md`](../../architecture-map.md) §Conventions.
- Skills own judgement (proposals, approvals); scripts own deterministic mechanics.
- Script output is JSON on stdout; a human error is one `second-brain: <message>` line on stderr with a non-zero exit (`scripts/lib/cli.mjs`).
- Tests use `node:test`; tests that need the real `qmd` binary skip when it is absent.

**Regulatory / external.**
- Personal notes are confidential (spec §6.1): search runs locally and note content does not leave the machine.
- No compliance regime and no security review: single local user, no new access boundary (spec §6.1).

## 3. Context and scope

The Owner asks an agent host to set up or repair a vault in a folder they choose. The plugin proposes what it will create, acts only after approval, and proves search works before saying the vault is ready. The trust boundary is the chosen folder: its contents are read and checked before anything is written or any search tool is run inside it.

<!-- brownfield: scaffold only — one placeholder skill (`skills/second-brain/`), `scripts/qmd.mjs` with a single `version` command, shared helpers in `scripts/lib/`. Map `reflects_commit` predates the scaffold; the scripts and skills were read directly. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Chooses the folder, approves the proposal, reads the result |
| Agent host (Claude Code or Codex) | System (external) | Loads the vault-setup skill, runs its shell commands, converses with the Owner |
| QMD CLI | System (external, local) | Indexes the vault, embeds text, answers searches |
| Model source (Hugging Face) | System (external, remote) | Serves the three model files on first use |
| Vault folder | Data (local disk) | Receives the structure, agreements, style profile, marker, search settings and index |

**C4 Context (L1):**

```mermaid
C4Context
    title vault-setup — System Context

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System(plugin, "Second Brain plugin", "Creates or repairs a vault and proves its search")
    System_Ext(qmd, "QMD CLI", "Local hybrid search")
    System_Ext(models, "Model source", "Hugging Face model files")
    SystemDb_Ext(vault, "Vault folder", "Markdown notes plus search settings and index")

    Rel(owner, host, "Asks for setup and approves")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Creates and repairs structure")
    Rel(plugin, qmd, "Runs indexing and trial search")
    Rel(qmd, vault, "Reads notes and writes the index")
    Rel(qmd, models, "Downloads models once", "HTTPS")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a command-line tool driven by a skill.** `target_surfaces: [cli]`: the Owner talks to the agent, the `vault-setup` skill runs the plugin's scripts, and there is no screen or server.
2. **The vault is self-contained.** Search settings and index live in the vault's own `.qmd/` folder, the marker and agreements in `_system/`; only the model files are shared by the machine. → [ADR-0001](adr/0001-keep-search-settings-and-index-in-the-vault-qmd-folder.md)
3. **Scripts do the mechanics, the skill does the judgement.** The scripts inspect the folder, the models and the index, return a plan and apply it after approval; the skill explains the plan, gets approval and writes the agreements and style profile in the Owner's language. → [ADR-0002](adr/0002-create-and-repair-vaults-with-a-script-that-plans-then-applies.md)
4. **"Ready" is earned by proof.** Only the script that ran a successful trial writes the ready state; neither the agent nor configuration output can. → [ADR-0003](adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md)

## 5. Building block view

One new skill over two scripts, following the repository's skills-first layout (ADR-0002 of the repository). File-system work and search work are separate scripts because QMD is reached only through `scripts/qmd.mjs`.

**Internal decomposition:**

```
skills/vault-setup/
├── SKILL.md               the guided run: check, propose, approve, apply, prove, report
├── references/            starting vault agreements and style-profile skeleton (English sources)
└── agents/openai.yaml     Codex metadata
scripts/
├── vault.mjs              new: inspect a folder, return the plan, apply it
├── qmd.mjs                extended: check prerequisites, download models, run the trial
└── lib/
    ├── vault-state.mjs    new: marker read and write, "is this a vault" and "inside a vault"
    ├── qmd-process.mjs    extended: run inside the vault with a cleaned environment
    └── cli.mjs            unchanged
tests/                     vault.test.mjs, qmd.test.mjs, fixture folders
```

**C4 Container (L2):**

```mermaid
C4Container
    title vault-setup — Containers

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(skill, "vault-setup skill", "Markdown Agent Skill", "Guides the run and writes agreements and style profile")
        Container(vaultcli, "Vault script", "Node ESM CLI", "Inspects, plans and applies the vault structure")
        Container(qmdcli, "QMD wrapper", "Node ESM CLI", "Checks prerequisites, models and index, downloads, runs the trial")
    }

    System_Ext(qmd, "QMD CLI", "Local hybrid search")
    System_Ext(models, "Model source", "Hugging Face model files")
    ContainerDb(vault, "Vault files", "Markdown and JSON", "Areas, agreements, style profile, marker, search settings")
    ContainerDb(index, "Vault index", "SQLite in .qmd", "Chunks and vectors, derived")

    Rel(owner, host, "Asks and approves")
    Rel(host, skill, "Loads and follows")
    Rel(skill, vaultcli, "Requests plan and apply")
    Rel(skill, qmdcli, "Requests check, download and trial")
    Rel(skill, vault, "Writes agreements and style profile")
    Rel(vaultcli, vault, "Inspects and creates")
    Rel(qmdcli, qmd, "Runs inside the vault")
    Rel(qmdcli, vault, "Writes the trial sample and ready state")
    Rel(qmdcli, index, "Reads the model record")
    Rel(qmd, vault, "Indexes notes")
    Rel(qmd, index, "Writes and searches")
    Rel(qmd, models, "Downloads once", "HTTPS")
```

## 6. Runtime view

**Critical flow 1: first run, from an empty folder to a ready vault**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill as vault-setup skill
    participant Vault as Vault script
    participant Wrapper as QMD wrapper
    participant Files as Vault files
    participant QMD as QMD CLI
    Owner->>Skill: asks to set up a vault in a folder
    Skill->>Wrapper: check prerequisites, models and index
    alt a prerequisite is missing
        Wrapper-->>Skill: what is missing and how to get it
        Skill-->>Owner: explains, nothing changed
    else prerequisites present
        Skill->>Vault: inspect the folder and plan
        Vault->>Files: read only
        alt folder refused
            Vault-->>Skill: reason
            Skill-->>Owner: refuses, nothing changed
        else plan returned
            Skill-->>Owner: proposal with download size
            alt not approved
                Owner->>Skill: declines
                Skill-->>Owner: nothing created or downloaded
            else approved
                Owner->>Skill: approves
                Skill->>Vault: apply the plan
                Vault->>Files: marker as unfinished first, then areas and search settings
                Skill->>Files: agreements and style profile
                Skill->>Wrapper: download models, reporting progress
                Wrapper->>QMD: fetch models
                Skill->>Wrapper: run the trial
                Wrapper->>Files: confirm agreements and style profile exist
                Wrapper->>Files: marker as unfinished, then add a temporary sample
                Wrapper->>QMD: index, embed, search both ways
                Wrapper->>Files: remove the sample
                alt proof holds
                    Wrapper->>Files: marker as ready
                    Wrapper-->>Skill: ready
                    Skill-->>Owner: the vault is ready
                else download or proof fails
                    Wrapper-->>Skill: reason, marker stays unfinished
                    Skill-->>Owner: not ready, run setup again after fixing
                end
            end
        end
    end
```

### Trial search and model proof

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Service
    participant D as Data store
    participant X as External system

    Note over C,S: Precondition: the structure, search settings and models are in place
    C->>S: run the trial search
    S->>D: read marker, agreements, style profile and search settings
    D-->>S: current state
    alt agreements or style profile missing, or settings differ from the generated ones
        S-->>C: not ready with the reason, search tool not run
    else checks pass
        S->>D: write marker as unfinished
        Note over S,D: persists vault marker
        S->>D: remove a leftover sample, add a uniquely named temporary sample to notes
        Note over S,D: persists temporary sample
        S->>X: index and embed the vault
        X->>D: write chunks and vectors
        Note over X,D: persists search index
        S->>D: read which model made the sample vectors
        D-->>S: model record
        S->>X: search for the sample by meaning, then with every search model
        X-->>S: results or failure
        S->>D: remove the sample from the notes and the index
        alt chosen model proven and both searches find the sample
            S->>D: write marker as ready
            Note over S,D: persists vault marker
            S-->>C: ready
        else model not proven, a model fails or the sample is not found
            S-->>C: not ready, names the invariant "search uses the chosen model" when the model is not proven
        end
    end
    Note over C,D: Postcondition: marker says ready only after a passed proof, the sample is gone
```

**Critical flow 2: repair run** — same participants. The proposal combines the vault script's structure plan with the wrapper's report on missing models and on an index that is absent, unreadable or built with another model. Approval is skipped only when nothing would be created, rewritten, rebuilt or downloaded. The trial always runs, and the marker is set to `unfinished` before it writes anything, so an interrupted run never stays `ready`. It is drawn below.

### Repair run

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Service
    participant D as Data store
    participant X as External system

    Note over C,S: Precondition: the folder carries the vault marker (healthy, incomplete, interrupted or moved)
    C->>S: run setup on the folder again
    S->>X: check prerequisites
    alt a prerequisite is missing
        S-->>C: what is missing and how to get it, nothing changed
    else prerequisites present
        S->>D: read marker, structure, search settings, agreements, models and index
        D-->>S: current state
        S-->>C: plan of what is missing or wrong
        Note over C,D: agreements that are empty, cut off or lack rules stay unchanged, the client names what is missing
        opt something would be created, rewritten, rebuilt or downloaded
            Note over C: shows the proposal with download size and any change to hand-edited settings
        end
        alt proposal not approved
            C->>S: decline
            S-->>C: nothing changed or downloaded
        else approved, or nothing to approve
            opt something to change
                C->>S: apply the plan
                S->>D: write marker as unfinished before any other change
                Note over S,D: persists vault marker
                S->>D: add missing areas and search settings
                Note over S,D: persists vault areas and search settings
                C->>D: create missing agreements or style profile in the conversation language
                Note over C,D: persists agreements and style profile
                S->>X: download missing models with progress, rebuild a bad index
                X->>D: write the index
                Note over X,D: persists search index
            end
            alt download or rebuild fails
                S-->>C: reason, marker stays unfinished
            else nothing failed
                C->>S: run the trial search
                S-->>C: ready, or not ready with the reason
            end
        end
    end
    Note over C,D: Postcondition: notes and existing agreements and style profile unchanged, an interrupted run continues on the next run
```

### Search over a ready vault

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Service
    participant D as Data store
    participant X as External system

    Note over C,S: Precondition: setup reported the vault ready
    C->>S: search the vault
    S->>D: read marker and search settings
    D-->>S: state and settings
    alt vault unfinished or settings differ from the generated ones
        S-->>C: search not run, run setup again
    else vault ready
        S->>X: run the search inside the vault
        X->>D: read the index of notes, maps and source records
        D-->>X: matches, never from attachments or the system area
        X-->>S: results
        S-->>C: matching notes, maps and source records
    end
    Note over C,D: Postcondition: nothing in the vault is changed
```

**Notes on the runtime view:**
- The generic participants map to §5 as follows: Client is the `vault-setup` skill acting for the Owner; Service is the vault script and the QMD wrapper; Data store is the vault files and the index; External system is the QMD CLI and, for downloads, the model source. Flow 1 keeps the concrete names.
- Flagged for implementation: flow 1 checks models and index before the folder is inspected. That check must not run QMD inside a folder that has not been accepted (§3 trust boundary).
- Flagged, open: when a ready vault has edited search settings or a wrong index and the Owner declines the rewrite, nothing is changed, so the marker still says `ready`. Spec AC-03 and AC-04 pull apart here; settle before the task breakdown.
- This feature builds no search command. The not-ready refusal and the settings check in "Search over a ready vault" bind the later steps that search.
- AC-11 is not a runtime step: it is the content of the starting agreements in `skills/vault-setup/references/`.

## 7. Deployment view

Everything runs on the Owner's Mac inside the agent host; there is no server, replica or background worker. The feature ships as part of the plugin, installed from this repository, so it adds no deployment unit.

**Monitoring:**
- The only signal is what the run reports: each script's JSON result, its one-line error, and the skill's progress messages.

**Scaling thresholds:**
- <!-- N/A: single user, one vault per run; the 60 s repeat-run budget is checked by timing (§10) -->

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Error handling | JSON on stdout, one `second-brain: <message>` line on stderr, non-zero exit; the skill stops on failure | `scripts/lib/cli.mjs`, `AGENTS.md` |
| Vault path | Every command takes the chosen folder as an explicit absolute argument, never the current folder; a folder inside the plugin's own is refused | here |
| Vault marker | `_system/vault.json` with plugin name, format number and state (`unfinished` or `ready`); written first; every trial writes `unfinished` before its sample; only a passed trial writes `ready`, and only when the agreements and style profile files exist (their content is not judged, spec §5 AC-13) | here, `scripts/lib/vault-state.mjs` |
| Folder rules | Empty means nothing visible; `.DS_Store`, `.obsidian` and `.git` are ignored; a folder inside a marked vault is refused | spec §5 AC-01, AC-05, AC-06 |
| Search settings | One generated `.qmd/index.yml`: collection path `.`, all three models named, `_system/` and `attachments/` ignored; written exactly as QMD itself would write it; any difference is shown in the proposal, and QMD never runs on a file that differs | here |
| QMD environment | Run inside the vault, only when `.qmd/index.yml` exists there; set `QMD_TRUST_LOCAL_CONFIG=1`; drop variables that redirect the config, index or models | ADR-0001, `scripts/lib/qmd-process.mjs` |
| Plan before approval | Structure from the vault script plus missing models and an absent, unreadable or wrong-model index from the wrapper; adding new notes to a healthy index is part of the check, not a change to approve | spec §5 AC-04, AC-07 |
| Trial sample | A uniquely named file in `notes/`, removed from disk and index afterwards; a leftover from an interrupted run is removed by the next one | here |
| Download | About 2.6 GB for the three models (measured 2026-12-22); stated before approval; run so that progress or a waiting notice appears at least every 60 s | here |
| Language | Agreements and style profile are written by the skill in the conversation language; folder names and machine fields stay English | spec §5 AC-01, AC-12 |
| Agreements check | The skill compares an existing file with the starting rules and names what is missing; it never edits it and it does not block readiness | spec §5 AC-13 |
| IDs | The plugin generates no note IDs in this feature | `AGENTS.md` |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Keep the search settings and index in the vault's `.qmd/` folder](adr/0001-keep-search-settings-and-index-in-the-vault-qmd-folder.md) | Accepted | §4 |
| 0002 | [Create and repair vaults with a script that plans, then applies after approval](adr/0002-create-and-repair-vaults-with-a-script-that-plans-then-applies.md) | Accepted | §4 |
| 0003 | [Prove the search model from the index and a trial search](adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md) | Accepted | §4 |

## 10. Quality requirements

**QG-1. Trustworthy "ready"**
- **When:** setup finishes its checks, including when the chosen model is not in use.
- **Then:** "ready" only after a search with every model a later search needs finds the sample and the chosen model is proven; 0 false "ready" reports within 60 days (spec §7).
- **How verify:** integration test against real `qmd` with a good vault (ready) and with a prepared index holding another model's vectors (not ready, invariant "search uses the chosen model" named).
- **Limit (accepted):** the indexing model is read directly; the query model is proven by vector size. Scripts run QMD only on the unchanged generated settings file and without model override variables, so the only fallback is the built-in default, whose vector size differs and fails (ADR-0003).

**QG-2. Preservation**
- **When:** setup runs on a new, healthy, incomplete, interrupted or moved vault, or a refused folder.
- **Then:** "0 notes, agreements or style profiles changed or removed; 0 files removed" (spec §6). The plugin's own trial sample and index are outside that count.
- **How verify:** file comparison before and after in tests, per fixture folder.

**QG-3. Self-containment**
- **When:** setup has completed.
- **Then:** "0 records about a particular vault kept outside it (downloaded models are shared)" (spec §6).
- **How verify:** integration test with isolated config and cache folders, then a file check.

**QG-4. Duration and visibility**
- **When:** a first run and a repeat run on the Owner's machine.
- **Then:** first run excluding download "≤ 180 s"; repeat run on a healthy vault "≤ 60 s"; "size of the download stated before approval; ≤ 60 s without progress or a waiting notice" (spec §6).
- **How verify:** timed runs and a timed manual check.

**QG-5. Both hosts**
- **When:** setup is run in each host.
- **Then:** "setup passes in 2 of 2 hosts: Claude Code and Codex" (spec §6).
- **How verify:** one run in each.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| A QMD upgrade changes the index table, config format or output, so the proof or the settings check fails | Medium | Fails closed as not ready; integration tests against the installed `qmd`; 2.9.0 is the verified version | neskor |
| The Codex sandbox may block the model download, writes outside the working folder or GPU use | Medium | Try one real Codex run early in implementation; the skill asks for the host's approval and reports a blocked step as not ready | neskor |
| The model download can outlast a host's command time limit | Medium | Run it in the background and check on it; a new run continues the setup | neskor |
| Trusting the local config would let an edited `.qmd/index.yml` run shell hooks or read outside folders | Medium | Scripts run QMD only on a file identical to the generated one | neskor |
| A search run outside the plugin may use another model without anyone noticing (spec §8) | Low | Repeating setup detects it; settle in the search-before-create step | neskor |
| The vault folder sits in a file-sync service and the index gets corrupted | Low | The index is derived; setup rebuilds it after approval | neskor |
| In a large vault the trial sample may not rank among the returned results, reporting a false "not ready" | Low | Unique sample text and a generous result count | neskor |
| Search is weaker while the vault holds only a few short notes (spec §1) | Low | No action in this feature; re-run the retrieval benchmark as the vault grows | neskor |
| `AGENTS.md` and the architecture map still say scripts only read the vault and vault content is Ukrainian (§1 overrides, ADR-0002) | Low | Update both as part of implementation | neskor |

**Accepted debt (acceptable in v1, plan to fix later):**
- Hand edits to `.qmd/index.yml` cannot be kept in a ready vault: setup shows the difference and either rewrites it after approval or stops.
- The query-side model proof rests on vector size (ADR-0003); a future QMD default of the same size would not be noticed.
- The marker has a format number but no upgrade path yet.
- A vault kept in git gets no ignore rule for the index file.

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | The single person who owns the vault and approves every write to it |
| Vault | The folder of Markdown notes that is the source of truth |
| Vault setup | Creating or repairing a vault's structure and its search |
| Vault agreements | The written rules of one vault, kept in its system folder |
| Style profile | Recorded evidence of how the Owner explains and accepts notes |
| Vault marker | The file in the system folder by which the plugin recognises its vault |
| Unfinished vault | A vault with a marker that has not yet passed the trial search |
| Trial search | The check at the end of setup that proves search uses the chosen model |
| Search settings | The `.qmd/index.yml` file: what is indexed and with which models |
| Index | The derived search database built from the vault's notes |
| Embedding model | The model that turns text into vectors for search by meaning |

