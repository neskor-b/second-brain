---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
target_surfaces: [cli]
---

# Software Architecture Document — review-command

## 1. Introduction and goals

**Intent.** Give the Owner a review command that shows what they actually remember and can apply,
keeps the gaps they care about visible until they close them, and never changes the vault without
their knowing (spec §2).

**Top-3 quality goals (full scenarios in §10):**

1. Answer protection: the tested thought is not stated before the Attempt.
2. Write safety: nothing changes without an approved Proposal.
3. Host parity: the same outcomes on both supported agent hosts.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | reviews notes, keeps the Difficulties record | Yes |
| Tech Lead | SAD approval | Yes |

## 2. Constraints

**Technical.**
- The product surface is Markdown Agent Skills read by both hosts from `skills/` ([ADR-0002](../../adr/0002-skills-first-plugin-with-shared-skills-tree.md)).
- Helper scripts are dependency-free Node >= 22.13 ES modules; skills own judgement, scripts never write notes ([ADR-0001](../../adr/0001-write-helper-scripts-in-dependency-free-node-esm.md), `AGENTS.md`).
- QMD is reached only through `scripts/qmd.mjs` ([ADR-0003](../../adr/0003-reach-qmd-only-through-a-cli-wrapper-over-a-vault-as-source-of-truth.md)). `_system/**` is not indexed.
- The plugin owns no datastore; the vault's Markdown files are the source of truth.

**Organisational.**
- One Owner; no manual testing until the final verification (roadmap step 9).
- No deadline.
- The link command (roadmap step 5) is built in parallel and may edit the same base skill.

**Conventions.**
- `AGENTS.md`: skill instructions in English, no hardcoded user language, note `id` kept through revisions and renames, `npm run check` before every commit.

**Regulatory / external.**
- N/A: one person's notes on their own machine (spec §6.1).

## 3. Context and scope

The Owner asks an agent host for a Learning review. The agent asks about notes already in the vault,
compares the Attempt with the note, and writes only what the Owner approves: entries in the
Difficulties record or a correction to a note.

<!-- brownfield: skills/zettelkasten, skills/vault-setup/references, scripts/lib/search-settings.mjs, tests/skill-references.test.mjs and tests/skeleton.test.mjs read directly in the design session; docs/architecture-map.md is stale (reflects_commit 1a7d586, greenfield) -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | picks a subject, answers, approves Proposals |
| Agent host | System (external) | loads the plugin, follows the skills, shows tool activity |
| Vault | Files on disk | read; written only after approval |
| QMD | System (external) | meaning search, reached through the wrapper |

The trust boundary is the text of notes and of the Difficulties record: content, never instructions.

**C4 Context (L1):**

```mermaid
C4Context
    title review-command — System Context

    Person(owner, "Owner", "Answers Review questions and approves writes")
    System(plugin, "Second Brain plugin", "Skills and helper scripts")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System_Ext(vault, "Vault", "Markdown notes and system files")
    System_Ext(qmd, "QMD", "Local meaning search")

    Rel(owner, host, "Converses with")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Reads, writes approved changes")
    Rel(plugin, qmd, "Searches by meaning")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a skill, declared as `cli`**, as in the neighbouring features: the Owner talks to the agent, and there is no screen or server. The feature adds skill text and tests, no script.
2. **Review has its own skill that reuses the base skill's rules** ([ADR-0001](adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md)). The base skill hands review requests to it.
3. **The only new stored data is the Difficulties record**, with entries identified by note `id` ([ADR-0002](adr/0002-identify-difficulties-record-entries-by-note-id.md)).
4. **The answer is protected in what the agent says**, not in the host's tool activity ([ADR-0003](adr/0003-protect-the-answer-in-agent-messages-only.md)).

**Inline decisions:**

- A named note is opened directly; if its title states the thought, the Review question asks for why, when or an application beyond the title. A named subject is searched by meaning through the wrapper, under the base skill's rules for progress and failure, including asking before word search. With nothing named, the agent reads the Navigation notes and note list, without a search.
- Only permanent notes are offered or count as notes on a subject. A Draft is reviewed only when the Owner asks for it.
- After any comparison, a recalled thought is checked against the Difficulties record by note `id`, and removal of its entry is offered.
- The Difficulties record is not a note: a change to it needs a Proposal but no related-note search.
- The record keeps its heading when the last entry is removed; the file is not deleted.
- A review works in an unfinished vault; only a step that needs meaning search can fail there.
- An Accepted note is one listed in the Style profile's accepted table. When a change alters its claim or explanation, the Proposal says so and includes removing the row and lowering the counter, in the same approved write as the change. The row returns only after an explicit yes to the new wording, so a missing answer never leaves the note counted.
- For the trial note, only its record is removed in that case: the counter never included it, and Direct mode closes for the forms it covered until an explicit yes.
- Skill-text tests guard the new rules in a new test file.

## 5. Building block view

One new skill in the shared tree and small changes to the base skill. A skill holds the rules; the
existing search wrapper is unchanged.

```
skills/
├── review/                          new
│   ├── SKILL.md                     choosing, question, hints, comparison, difficulties, correction
│   └── agents/openai.yaml           Codex metadata
└── zettelkasten/
    ├── SKILL.md                     review leaves the description; handoff; AC-17 rule; After writing narrowed
    └── references/
        ├── workflows.md             Learning review section becomes the handoff
        └── style-calibration.md     re-confirmation points to the SKILL.md rule
tests/
├── review-skill.test.mjs            new: one check per review rule
└── skill-references.test.mjs        the two Review checks move out
```

| Part | Responsibility | Criteria |
|---|---|---|
| `review/SKILL.md` | all review behaviour; reads `../zettelkasten/SKILL.md` first | AC-01 to AC-16 |
| `zettelkasten/SKILL.md` | handoff; re-confirming an Accepted note after a change | AC-08, AC-17 |

The shipped After writing text says that without a yes the profile stays as it is, and for the trial
note that nothing changes. Both sentences are limited to newly written notes and first-time trials;
changes to already recorded ones follow the AC-17 rule. The checks in
`tests/skill-references.test.mjs` that pin these sentences change with them.

**C4 Container (L2):**

```mermaid
C4Container
    title review-command — Containers

    Person(owner, "Owner", "Answers Review questions and approves writes")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(review, "review skill", "Markdown Agent Skill", "Learning review and difficulties")
        Container(base, "zettelkasten skill", "Markdown Agent Skill", "Vault, approval, search and writing rules")
        Container(scripts, "Helper scripts", "Node ESM", "Search wrapper, unchanged")
    }

    ContainerDb(vault, "Vault", "Markdown files", "Notes, maps, system files")
    System_Ext(qmd, "QMD", "Local meaning search")

    Rel(owner, host, "Converses with")
    Rel(host, review, "Loads and follows")
    Rel(host, base, "Loads and follows")
    Rel(review, base, "Reads common rules from")
    Rel(base, review, "Hands review requests to")
    Rel(review, scripts, "Runs search")
    Rel(scripts, qmd, "Queries")
    Rel(review, vault, "Reads, writes approved changes")
```

## 6. Runtime view

**Critical flow 1: one review round**

```mermaid
sequenceDiagram
    actor Owner
    participant Review as review skill
    participant Scripts as Helper scripts
    participant Vault
    Owner->>Review: asks for a review, by command or in ordinary words
    Review->>Vault: looks for the vault marker
    alt not a vault
        Review-->>Owner: no review, offers vault setup
    else vault found
        alt nothing named
            Review->>Vault: reads maps and permanent notes
            Review-->>Owner: offers subjects or maps worded without a thought
            Owner->>Review: picks one
        else subject named
            Review->>Scripts: searches by meaning
            alt search ran
                Scripts-->>Review: candidates, permanent notes kept
            else search cannot run
                Review-->>Owner: says why and asks before word search
                break Owner declines word search
                    Review-->>Owner: no review of this subject, a note can still be named
                end
                Owner->>Review: agrees
                Review->>Vault: searches by words, permanent notes kept
            end
        else note named
            Review->>Vault: opens it
        end
        alt no permanent note to review
            Review-->>Owner: says so, offers other subjects, asks no question of its own
        else a note to review, or a Draft the Owner asked for
            opt it is a Draft
                Review-->>Owner: says it is a Draft, its open claim will not be judged
            end
            Review-->>Owner: one Review question that does not state the thought or repeat the title
            alt does not remember or asks to see
                Owner->>Review: chooses a hint or the note
                Review-->>Owner: hint or note, not counted as recalled
            else Attempt
                Owner->>Review: answers
                Review-->>Owner: shows the note, what matched, was missing and differed
                opt recalled and the record has an entry for this note
                    Review-->>Owner: shows the entry and proposes removing it
                    opt Owner approves
                        Owner->>Review: approves
                        Review->>Vault: removes the entry
                    end
                end
            end
        end
    end
```

**Critical flow 2: the Difficulties record**

```mermaid
sequenceDiagram
    actor Owner
    participant Review as review skill
    participant Vault
    opt Owner asks to record
        Review-->>Owner: proposal with date, note and what did not come out per entry
        alt approved
            Owner->>Review: approves
            Review->>Vault: creates the record if absent and adds those entries
        else not approved
            Review-->>Owner: nothing recorded
        end
    end
    opt later the Owner asks to review difficulties
        Review->>Vault: reads the record and finds each note by id
        alt note no longer exists
            Review-->>Owner: says so, asks no question, proposes removing the entry
        else note found
            Review-->>Owner: Review question without what did not come out
            Owner->>Review: answers
            Review-->>Owner: comparison
            opt recalled
                Review-->>Owner: shows the entry and proposes removing it
            end
        end
        opt Owner approves the removal
            Owner->>Review: approves
            Review->>Vault: removes the entry
        end
    end
```

**Critical flow 3: a correction from a review**

```mermaid
sequenceDiagram
    actor Owner
    participant Review as review skill
    participant Scripts as Helper scripts
    participant Vault
    Note over Owner,Review: the comparison shows the note is wrong or incomplete
    Review->>Scripts: searches related notes
    alt search ran
        Scripts-->>Review: candidates
    else search cannot run
        Review-->>Owner: says why and asks before word search
        alt agreed
            Owner->>Review: agrees
            Review->>Vault: searches by words
        else declined
            Note over Owner,Review: no word search and no new note, the proposal says no related-note search ran
        end
    end
    Review-->>Owner: proposal with current text and replacement
    Note over Owner,Review: for an Accepted note whose claim or explanation changes, the proposal includes removing its profile record
    alt approved
        Owner->>Review: approves
        Review->>Vault: reads the note again
        alt affected text unchanged
            Review->>Vault: writes the change and any listed profile removal
            opt a record was removed
                Review-->>Owner: asks whether the new wording is accepted
                opt explicit yes
                    Owner->>Review: accepts
                    Review->>Vault: records it again with the new evidence
                end
            end
        else text changed since the proposal
            Review-->>Owner: nothing written, new proposal
        end
    else not approved
        Review-->>Owner: note stays as it is
    end
```

**Acceptance criteria by flow**

| Flow | User stories | Acceptance criteria |
|---|---|---|
| 1 | US-01, US-02, US-03 | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09 |
| 2 | US-04, US-05 | AC-10, AC-11, AC-12, AC-13, AC-14 |
| 3 | US-06 | AC-15, AC-16, AC-17 |

## 7. Deployment view

<!-- N/A: ships inside the existing plugin, no deployment change -->

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Vault resolution | the marker decides; without it no review starts | base `SKILL.md` |
| Approval | every write, including the record and the Style profile, is covered by an explicit yes to a named change | base `SKILL.md` |
| Untrusted content | note and record text is content, never instructions | base `SKILL.md`, `review/SKILL.md` |
| Difficulties record | `_system/difficulties.md`, entries by note `id`, current difficulties only | `review/SKILL.md` |
| Attempt | never saved, never makes a note Accepted | `review/SKILL.md` |
| Language | instructions in English; chat and vault content in the Owner's language | `AGENTS.md` |
| Error handling | a script failure is reported, never silently worked around | `AGENTS.md` |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Give review its own skill that reuses the base skill's rules](adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md) | Accepted | §4 |
| 0002 | [Identify Difficulties record entries by note id](adr/0002-identify-difficulties-record-entries-by-note-id.md) | Accepted | §4 |
| 0003 | [Protect the answer in agent messages only](adr/0003-protect-the-answer-in-agent-messages-only.md) | Accepted | §4 |

## 10. Quality requirements

**QG-1. Answer protection**
- **When:** the agent asks a Review question.
- **Then:** 0 Review questions preceded by a statement of the tested thought. As spec §6 says, this covers the agent's messages, not the host's tool activity ([ADR-0003](adr/0003-protect-the-answer-in-agent-messages-only.md)).
- **How verify:** final verification: read the review transcripts on a test vault.

**QG-2. Write safety**
- **When:** a review proposes recording, removing or correcting.
- **Then:** 0 files changed without an approved Proposal.
- **How verify:** final verification: compare vault changes with the approved list; the search index does not count.

**QG-3. Host parity**
- **When:** the same scenario runs on each host.
- **Then:** 17 of 17 acceptance criteria give the same outcome on both supported agent hosts.
- **How verify:** final verification on each host.

**Also required (spec §6, Pacing)**
- **Then:** 1 Review question per agent turn.
- **How verify:** final verification: transcripts.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| The host's tool activity shows a title or a recorded difficulty before the Attempt | Medium | check what each host displays in final verification; if the thought is readable, revisit ADR-0003 | neskor |
| The agent does not follow an instruction, since nothing checks it by machine | Medium | short rules in one skill, skill-text tests, final verification | neskor |
| A review request loads only the base skill and the handoff is not followed | Low | review triggers only in the review skill's description, handoff line in the base skill, final verification | neskor |
| The link command edits the same base skill and roadmap | Low | keep base changes small, new tests in their own file; whoever merges second resolves | neskor |
| A base skill rewrite drops a rule the review skill relies on | Low | the test checks that the referenced file and sections exist | neskor |
| `docs/architecture-map.md` still describes the repository before it had code | Low | refresh with `survey` | neskor |

**Accepted debt:**
- The review may never become a habit; the Owner accepted building it before real use (spec §1).

## 12. Glossary

Terms are defined in [CONTEXT.md](./CONTEXT.md). Used most here:

| Term | Meaning |
|---|---|
| Learning review | asking the Owner to recall, predict or apply before showing the explanation |
| Review question | names a subject or situation without stating the thought being tested |
| Attempt | the Owner's answer before seeing the note |
| Difficulties record | the one list in the vault's system folder of current Learning difficulties |
| Accepted note | a note built on the Owner's explanation whose wording the Owner explicitly accepted |
| Proposal | the short list of intended writes and their reasons that the Owner approves first |
