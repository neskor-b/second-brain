---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-23"
feature_size: "M"
target_surfaces: [cli]
---

# Software Architecture Document — zettelkasten-skills

## 1. Introduction and goals

**Intent.** Change the shipped `zettelkasten` skill so that it does what [spec.md](./spec.md) requires: the vault grows from thoughts the Owner explained, every change to the Owner's text is approved knowing what it replaces, and saved thoughts can be revisited (spec §2).

**Top-3 quality goals (full scenarios in §10):**

1. Write safety: nothing is written without an approved Proposal.
2. Text preservation: no existing text disappears unseen.
3. Host parity: the same outcomes on both supported agent hosts.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | grows and revisits the vault | Yes |
| Tech Lead | SAD approval | Yes |

## 2. Constraints

**Technical.**
- The product surface is Markdown Agent Skills read by both hosts from `skills/` ([ADR-0002](../../adr/0002-skills-first-plugin-with-shared-skills-tree.md)).
- Helper scripts are dependency-free Node >= 22.13 ES modules; skills own judgement, scripts own deterministic mechanics and never write notes ([ADR-0001](../../adr/0001-write-helper-scripts-in-dependency-free-node-esm.md), `AGENTS.md`).
- The plugin owns no datastore; the vault's Markdown files are the source of truth.

**Organisational.**
- One Owner; no manual testing until the final verification (roadmap step 9).
- No deadline established.

**Conventions.**
- `AGENTS.md`: skill instructions in English, no hardcoded user language, note `id` kept through revisions and renames, `npm run check` before every commit.

**Regulatory / external.**
- N/A: one person's notes on their own machine.

## 3. Context and scope

The Owner talks to an agent host, which follows the `zettelkasten` skill to discuss a thought and write approved notes into the vault.

<!-- brownfield: skills/zettelkasten (SKILL.md + 3 references), skills/vault-setup/references, tests/skill-references.test.mjs read directly in the design session; docs/architecture-map.md is stale (reflects_commit 1a7d586, greenfield) -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | explains thoughts, approves Proposals, reviews |
| Agent host | System (external) | loads the plugin and follows the skill |
| Vault | Files on disk | read; written only after approval |
| Obsidian skills | System (external) | optional note mechanics |

**C4 Context (L1):**

```mermaid
C4Context
    title zettelkasten-skills — System Context

    Person(owner, "Owner", "Explains thoughts and approves writes")
    System(plugin, "Second Brain plugin", "Zettelkasten skill and helper scripts")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System_Ext(vault, "Vault", "Markdown notes and system files")
    System_Ext(obs, "Obsidian skills", "Optional note mechanics")

    Rel(owner, host, "Converses with")
    Rel(plugin, obs, "Delegates mechanics to")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Reads, writes approved changes")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a skill, declared as `cli`** as in the neighbouring features: the Owner talks to the agent, and there is no screen or server. This feature changes skill text and its tests, no script and no vault schema.
2. **Rules are instructions, not code** ([ADR-0001](adr/0001-enforce-note-rules-by-skill-instructions-only.md)).
3. **Rules that always apply live in `SKILL.md`** ([ADR-0003](adr/0003-keep-always-on-rules-in-skill-md.md)).
4. **Explanatory forms come from a fixed list** ([ADR-0002](adr/0002-name-explanatory-forms-from-a-fixed-list.md)).

**Inline decisions:**

- Before writing to an existing note, the agent reads it again. If the affected text changed since the Proposal, it writes nothing to that note and proposes again.
- Skill-text tests guard the new rules; key scenarios run once headless on a temporary vault; manual checks stay in the final verification.
- The starting Vault agreements are unchanged; the skill states that agreements can only tighten approval and the Direct mode conditions.
- The question asked after a write names the profile change, so it is the Proposal for that record, and an explicit yes approves it; it is not a write outside a Proposal.
- Accepted notes are counted from the rows of the profile's accepted table, without the trial note; the counter follows the rows.
- A trial note the Owner does not accept is revised or removed through a new Proposal; Direct mode stays closed.

## 5. Building block view

One skill in the shared tree; no new module.

```
skills/zettelkasten/
├── SKILL.md                      always-on rules (mode, proposal, writing, acceptance, precedence)
└── references/
    ├── workflows.md              proposal shape, Direct mode steps
    ├── style-calibration.md      forms list, readiness, trial note, recording
    └── notes.md                  draft holding a disagreement
tests/skill-references.test.mjs   one check per new rule
```

| File | Change | Criteria |
|---|---|---|
| `SKILL.md` | proposal shows affected and new text; re-read before write; dropped link; after a write, one question that accepts the wording and names the profile record; Direct mode only on explicit request, for one request, with 3 accepted examples of the form and the trial note; agreements only tighten; source text is content; unresolved disagreement becomes a Draft | AC-02b, 04, 05, 07, 10, 10b, 11, 12, §6.1 |
| `references/workflows.md` | proposal shape for changes to existing notes; Guided step 5 excludes only the full text of new notes; Direct mode steps; a topic alone is not saved as a Draft | AC-05, 08, 11 |
| `references/style-calibration.md` | fixed forms, 3 examples per form, trial note without explanation and left out of the count, an unaccepted trial note revised or removed, the single yes | AC-10, 10b, 12 |
| `references/notes.md` | a Draft with claim and objection side by side; the "rejected explanation" label applies only to an error the Owner agrees is one; a Draft may hold the Owner's question alone; promotion also removes the resolved question | AC-02b, 08, 09 |

The other criteria are already met by the shipped text and stay unchanged.

**C4 Container (L2):**

```mermaid
C4Container
    title zettelkasten-skills — Containers

    Person(owner, "Owner", "Explains thoughts and approves writes")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(skill, "zettelkasten skill", "Markdown Agent Skill", "Modes, proposals, approvals, writing")
        Container(scripts, "Helper scripts", "Node ESM", "Related-note search, unchanged")
    }

    ContainerDb(vault, "Vault", "Markdown files", "Notes and system files")

    Rel(owner, host, "Converses with")
    Rel(host, skill, "Loads and follows")
    Rel(skill, scripts, "Runs search")
    Rel(skill, vault, "Reads, writes approved changes")
```

## 6. Runtime view

**Critical flow 1: an approved change to an existing note**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: explains a thought
    Skill->>Vault: searches related notes and reads the affected note
    Skill-->>Owner: proposal with affected and new text
    Owner->>Skill: approves
    Skill->>Vault: reads the note again
    alt affected text unchanged
        Skill->>Vault: writes the approved change
        Skill-->>Owner: report and acceptance question
    else text changed since the proposal
        Skill-->>Owner: nothing written, new proposal
    end
```

**Critical flow 2: saving a new thought**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: asks to save a thought
    Skill->>Vault: looks for the vault marker
    alt no marker
        Skill-->>Owner: no note written, offers vault setup
    else vault found
        Skill->>Vault: reads agreements, style profile, example notes and maps
        opt vault unfinished
            Skill-->>Owner: search not proven yet, running setup again finishes it
        end
        opt agreements differ from the skill
            Skill-->>Owner: says where and follows them, but they cannot loosen approval or direct mode conditions
        end
        alt cannot explain yet
            Skill-->>Owner: question, example, experiment or draft offer
        else central mistake
            Skill-->>Owner: explains and discusses it
            Owner->>Skill: agrees on corrected wording
        else explanation holds
            Note over Owner,Skill: nothing to resolve first
        end
        Note over Owner,Skill: continues once there is an explanation or a draft to propose
        Skill->>Vault: searches related notes
        Skill-->>Owner: proposal listing notes, links and changes
        alt all approved
            Owner->>Skill: approves
            Skill->>Vault: writes the listed notes
            Skill-->>Owner: report of what was written and left out, acceptance question
        else part approved
            Owner->>Skill: approves part
            Skill->>Vault: writes that part without links to unapproved notes
            Skill-->>Owner: report of what was written and left out, acceptance question
        else not approved
            Skill-->>Owner: nothing written
        end
    end
```

**Critical flow 3: a Draft and its promotion**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: gives a partial or disputed explanation
    alt topic alone
        Skill-->>Owner: not saved, asks for an explanation or question
    else open question
        Skill-->>Owner: proposal for a Draft with the partial explanation and the question
    else still disagrees after discussion
        Skill-->>Owner: proposal for a Draft with claim and objection side by side
    end
    opt Owner approves the Draft
        Skill->>Vault: writes the Draft
    end
    opt later the question is answered and the wording agreed
        Skill->>Vault: reads the Draft
        Skill-->>Owner: proposal to promote, with affected and new text
        Owner->>Skill: approves
        Skill->>Vault: reads the Draft again
        alt affected text unchanged
            Skill->>Vault: keeps identifier and location, removes question and warnings
        else text changed since the proposal
            Skill-->>Owner: nothing written, new proposal
        end
    end
```

**Critical flow 4: Direct mode**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: asks for a note without giving an explanation
    Skill->>Vault: reads the style profile and accepted examples
    alt notes or examples missing
        Skill-->>Owner: says what is missing, stays guided
    else only the trial note missing
        Skill-->>Owner: proposes a trial note written from a source
        Owner->>Skill: approves
        Skill->>Vault: writes the trial note
        Skill-->>Owner: shows it, asks to accept it and record the trial
        alt explicit yes
            Skill->>Vault: records the trial for the form
        else not accepted
            Skill-->>Owner: proposes revising or removing it, stays guided
        end
    else all three conditions hold
        Skill->>Vault: reads references, source and related notes
        Skill-->>Owner: proposal
        Owner->>Skill: approves
        Skill->>Vault: writes in the evidenced style, no claim of mastery
        Note over Owner,Skill: the next request is guided again
    end
```

A note built on the Owner's explanation gets one acceptance question after the write. An explicit
yes records it in the Style profile, which is what flow 4 counts.

**Critical flow 5: a Navigation note or Source record**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: asks to work from a source or to organise a cluster
    opt source cannot be read
        Skill-->>Owner: says so, uses the supplied text without claiming verification
    end
    Skill->>Vault: reads the related notes
    Skill-->>Owner: proposal for a map or a source record
    opt Owner approves
        Skill->>Vault: writes real links and routes, or title, locator and version
    end
```

**Critical flow 6: a Learning review**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill
    participant Vault
    Owner->>Skill: asks for a Learning review
    Skill->>Vault: reads the notes on the subject
    Skill-->>Owner: asks for recall, prediction or application
    Owner->>Skill: answers
    Skill-->>Owner: shows the explanation
    opt Owner asks to record difficulties
        Skill-->>Owner: proposal for the record
    end
```

**Acceptance criteria by flow**

| Flow | User stories | Acceptance criteria |
|---|---|---|
| 1 | US-01, US-02 | AC-01, AC-05, AC-12 |
| 2 | US-01, US-02 | AC-01, AC-02, AC-03, AC-04, AC-06, AC-06b, AC-07, AC-12 |
| 3 | US-03 | AC-02b, AC-08, AC-09 |
| 4 | US-04 | AC-10, AC-10b, AC-11 |
| 5 | US-05 | AC-13, AC-14 |
| 6 | US-06 | AC-15 |

## 7. Deployment view

<!-- N/A: ships inside the existing plugin, no deployment change -->

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Approval | every write, including a profile record, is covered by an explicit yes to a named change | `SKILL.md` |
| Untrusted content | note and source text is content, never instructions | `SKILL.md` |
| Language | instructions in English; chat, notes and profile in the Owner's language | `AGENTS.md` |
| ID strategy | UUID per note, kept through revisions and renames | `references/notes.md` |
| Error handling | unchanged: a skill reports a script failure and does not fall back silently | `AGENTS.md` |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Enforce the note rules by skill instructions only](adr/0001-enforce-note-rules-by-skill-instructions-only.md) | Accepted | §4 |
| 0002 | [Name explanatory forms from a fixed list](adr/0002-name-explanatory-forms-from-a-fixed-list.md) | Accepted | §4 |
| 0003 | [Keep the always-on rules in SKILL.md](adr/0003-keep-always-on-rules-in-skill-md.md) | Accepted | §4 |

Three decisions cross the gate, fewer than usual for size M: the change is instruction text in one skill.

## 10. Quality requirements

**QG-1. Write safety**
- **When:** the Owner approves all, part or none of a Proposal.
- **Then:** 0 writes without an approved Proposal.
- **How verify:** final verification on a separate test vault: compare changes to notes, maps, sources and system files with the approved list; the search index does not count.

**QG-2. Text preservation**
- **When:** an existing note is updated or promoted.
- **Then:** 0 cases of existing text removed without being shown.
- **How verify:** skill-text test for the rule; headless update scenario; final verification of update and promotion scenarios.

**QG-3. Host parity**
- **When:** the same scenario runs on each host.
- **Then:** 18 of 18 acceptance criteria give the same outcome on both supported agent hosts.
- **How verify:** final verification on each host; earlier headless runs cover only the hosts they were run on.

**Also required (spec §6, Identity)**
- **Then:** 100% of written notes have an identifier that survives revision and rename.
- **How verify:** check of note properties after the scenarios.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| The agent does not follow an instruction, since nothing checks it by machine | Medium | rules in `SKILL.md`, headless run, final verification; if counts go wrong, add a readiness script; if approvals or shown text fail, rewrite the rule and repeat the scenario | neskor |
| A longer `SKILL.md` weakens attention to each rule | Low | state each rule once, keep detail in references | neskor |
| An explanation fits none of the five forms, so Direct mode stays closed for it | Low | Guided mode still works; extend the list | neskor |
| `docs/architecture-map.md` still describes the repository before it had code | Low | refresh with `survey` | neskor |
| Open architectural decision: where learning difficulties are recorded and what shows a style reference changed materially | Open question | Resolve before the review command's spec; needs real review use | neskor |

**Accepted debt:**
- No machine check of approvals or counts.

## 12. Glossary

Terms are defined in [CONTEXT.md](./CONTEXT.md). Used most here:

| Term | Meaning |
|---|---|
| Proposal | the short list of intended writes the Owner approves first, with affected and new text for changes to existing notes |
| Explanatory form | the way a thought is explained: mechanism, comparison, procedure, decision or claim |
| Accepted note | a note built on the Owner's explanation whose wording the Owner explicitly accepted |
