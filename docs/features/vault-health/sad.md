---
status: Draft
owner: "neskor"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-24"
feature_size: "S"
target_surfaces: [cli]
---

# Software Architecture Document — vault-health

<!-- 12 Arc42 sections. Empty section → <!-- N/A: <one-line reason> -->. -->
<!-- C4 Context (L1) lives inline in §3. C4 Container (L2) lives inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR — no inventing, no rounding. -->

## 1. Introduction and goals

**Intent.** On request, the Owner learns about every broken or ambiguous link and every orphan note in the vault, can trust that report, and can repair a link without losing control over the wording of their notes (spec §2).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. Trustworthy report: no false alarm on valid writing, and never "healthy" when something was not read.
2. Completeness: every seeded problem is found and every note is accounted for.
3. Note safety: a check changes nothing; a repair writes only what the Owner approved.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Reads the report and approves every repair | No |
| Tech Lead | SAD approval | Yes |
| Security Lead | Reviewer of the spec; no security review required (spec §6.1) | No |

## 2. Constraints

**Technical.**
- JavaScript, Node >= 22.13, ES modules (`.mjs`), zero runtime dependencies, no build step (repository ADR-0001), so there is no Markdown or YAML library.
- Hosts: Claude Code and Codex, one shared `skills/` tree (repository ADR-0002).
- macOS only, single operator. No plugin datastore and no migrations.

**Organisational.**
- Size S: about one week, 2 to 5 pull requests (`.size`). Route `quick`.
- No deadline (spec §1).
- One person: the Owner is also the maintainer.
- Roadmap step 5 (link command) is built in parallel; `skills/link/` is its zone and is not touched.

**Conventions.**
- [`AGENTS.md`](../../../AGENTS.md) and [`docs/architecture-map.md`](../../architecture-map.md) §Conventions.
- Skills own judgement (proposals, approvals); scripts own deterministic mechanics and never write notes.
- Script output is JSON on stdout; a human error is one `second-brain: <message>` line on stderr with a non-zero exit (`scripts/lib/cli.mjs`). No silent fallback.
- Tests use `node:test` with `node:assert/strict`.
- A capability is a skill folder under `skills/`.

**Regulatory / external.**
- Personal notes are confidential (spec §6.1): the check runs locally and stores nothing.
- No compliance regime and no security review (spec §6.1).

## 3. Context and scope

Links in the vault are written by name, so a rename, a deletion or a hand edit can break them silently. On request the plugin reads the vault and reports what no longer connects; if the Owner then asks, the agent proposes a repair. The trust boundary is the vault folder: nothing outside it is read, and text found in notes is content, never instructions (spec §6.1).

<!-- brownfield: `scripts/` has `qmd.mjs`, `vault.mjs` and shared `lib/`; skills `vault-setup` and `zettelkasten` are shipped; nothing parses links yet. The architecture map (`reflects_commit` 1a7d586) predates the code; scripts and skills were read directly. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Asks for a health check, asks for a repair, approves it |
| Agent host (Claude Code or Codex) | System (external) | Loads the skills and runs their shell commands |
| Vault folder | Data (local disk) | Notes and attachments read by the check; notes written only by an approved repair |

**C4 Context (L1):**

```mermaid
C4Context
    title vault-health — System Context

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")
    System(plugin, "Second Brain plugin", "Reports broken links and orphan notes, proposes repairs")
    SystemDb_Ext(vault, "Vault folder", "Markdown notes and attachments")

    Rel(owner, host, "Asks for a health check or a repair")
    Rel(host, plugin, "Loads and follows")
    Rel(plugin, vault, "Reads it, writes approved repairs")
```

## 4. Solution strategy

**Top strategic choices:**

1. **The surface is a command-line tool driven by a skill.** `target_surfaces: [cli]`, as in the shipped features: the Owner talks to the agent, the skill runs a script, and there is no screen or server.
2. **A script finds, from one list of files.** One walk lists every file and reads every note; links are resolved only against that list. It does not use search, the index or the Obsidian app. → [ADR-0001](adr/0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md)
3. **The script states facts, the skill judges.** The report names what is broken and why, the candidates of an ambiguous link and the notes that carry a missing name as an alias. It never guesses a target from a similar name. The skill treats a target as evident only when it can cite a fact for it; otherwise it asks.
4. **A repair is an ordinary write with one exception.** It follows the `zettelkasten` rules (proposal, approval, re-read before writing) and needs no related-note search. It changes only the link and keeps the words the reader sees. → [ADR-0002](adr/0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md)

## 5. Building block view

One new skill and one new read-only command, following the repository's skills-first layout. Parsing is kept apart from the command so that another command can reuse it.

**Internal decomposition:**

```
skills/vault-health/         new: SKILL.md, agents/openai.yaml
skills/zettelkasten/
├── SKILL.md                 changed: the link-repair exception in Related-note search
└── references/workflows.md  changed: link repair under Maintenance; its proposal says no search was needed
skills/vault-setup/SKILL.md  changed: description sends broken links and orphan notes to vault-health
scripts/
├── health.mjs               new: `health.mjs <vault> [--page N]`, the report
└── lib/
    ├── links.mjs            new: links, anchors, aliases and code in one note; name matching
    ├── vault-path.mjs       reused: absolute path, not the plugin's folder
    └── vault-state.mjs      reused: marker (read only)
tests/                       health.test.mjs, links.test.mjs, extended skill-references.test.mjs
```

**C4 Container (L2):**

```mermaid
C4Container
    title vault-health — Containers

    Person(owner, "Owner", "Owns the vault and approves every write")
    System_Ext(host, "Agent host", "Claude Code or Codex")

    Container_Boundary(plugin, "Second Brain plugin") {
        Container(health, "vault-health skill", "Markdown Agent Skill", "Presents the report, finds the evident target, asks when unclear")
        Container(zettel, "zettelkasten skill", "Markdown Agent Skill", "Owns the rules for every write to a note")
        Container(script, "Health script", "Node ESM CLI", "Lists files, reads notes, resolves links, reports")
    }

    ContainerDb(vault, "Vault files", "Markdown and other files", "Notes, attachments, marker")

    Rel(owner, host, "Asks for a check or a repair")
    Rel(host, health, "Loads and follows")
    Rel(health, script, "Runs, receives the report")
    Rel(health, zettel, "Follows its rules for a repair")
    Rel(health, vault, "Reads notes, writes approved repairs")
    Rel(script, vault, "Reads only")
```

## 6. Runtime view

**Critical flow 1: health check**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill as vault-health skill
    participant Script as Health script
    participant Vault as Vault files
    Owner->>Skill: asks for a health check
    Skill->>Script: check the vault
    Script->>Vault: read the marker
    alt not a Second Brain vault, or its system folder or marker is a link
        Script-->>Skill: refusal with the reason
        Skill-->>Owner: why, and offers vault setup
    else our vault, ready or unfinished
        Script->>Vault: list every file and read every note
        Note over Script,Vault: an unreadable file or a symbolic link is recorded as not checked
        Script->>Script: resolve links against the list
        Script-->>Skill: report
        alt everything read and nothing found
            Skill-->>Owner: vault is healthy, number of notes checked
        else findings or something not checked
            Skill-->>Owner: broken, ambiguous, orphans and what was not checked
        end
    end
```

**Critical flow 2: repair a reported link**

```mermaid
sequenceDiagram
    actor Owner
    participant Skill as vault-health skill
    participant Rules as zettelkasten skill
    participant Vault as Vault files
    Owner->>Skill: asks to fix a finding
    alt the finding is an orphan note
        Skill-->>Owner: a note may stay isolated, connections are the link command's job
    else broken or ambiguous link
        Skill->>Rules: load the write rules
        Skill->>Vault: read the note and the possible targets
        alt no single evident target
            Skill-->>Owner: says so, shows candidates if any, asks
            Owner->>Skill: names the target or stops
        end
        Skill-->>Owner: proposal with old text, new text and why
        alt Owner approves
            Owner->>Skill: yes
            Skill->>Vault: read the note again
            alt affected text changed
                Skill-->>Owner: nothing written, new proposal
            else unchanged
                Skill->>Vault: write the approved repair
                Skill-->>Owner: what changed, confirmed by a new check
            end
        else Owner declines
            Skill-->>Owner: nothing changed
        end
    end
```

### Critical flow 3: classify links and notes

Detail of the "resolve links" step in flow 1. The client is the vault-health skill, the service is the health script, the data store is the vault files.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Service
    participant D as Data store

    Note over C,D: Precondition: the folder is a Second Brain vault
    C->>S: check the vault
    S->>D: list files and read notes
    D-->>S: file list and note contents
    S->>S: set aside link-like text inside code and web addresses
    loop every remaining link
        S->>S: match the name or path, ignoring letter case and Unicode form
        alt several files match
            S->>S: record as ambiguous with every candidate
        else the target is outside the vault
            S->>S: record as broken, outside, without reading there
        else nothing matches
            S->>S: record as broken, grouped by missing target
            opt the missing name is an alias of a note
                S->>S: name the notes that carry the alias
            end
        else one match but the heading or block is missing
            S->>S: record as broken, the target exists but the place does not
        else one match
            S->>S: accept the link, nothing to report
        end
    end
    loop every note
        alt no link to another existing note in either direction
            S->>S: record as orphan and mark whether it is a draft
        else at least one such link
            S->>S: count as connected
        end
    end
    S-->>C: broken, ambiguous and orphan findings
    Note over C,D: Postcondition: valid writing raises no finding
```

### Critical flow 4: partial reading and a long report

Detail of the reading and reporting steps in flow 1. Participants are as in flow 3. The user is the Owner.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as Client
    participant S as Service
    participant D as Data store

    Note over C,D: Precondition: the folder is a Second Brain vault
    U->>C: asks for a health check
    C->>S: request the first page
    S->>D: list files and read notes
    alt the vault folder itself cannot be read
        D-->>S: read failure
        S-->>C: refusal with the reason
        C-->>U: why the check could not run
    else the vault folder is readable
        D-->>S: files, contents and what could not be read
        opt a file is unreadable or a folder is a symbolic link, outside system and hidden folders
            S->>S: name it as not checked and mark the result incomplete
        end
        S-->>C: page with counts, completeness, health and page total
        loop every further page
            C->>S: request the next page
            S->>D: list files and read notes again
            D-->>S: current files and contents
            S-->>C: that page with the same summary fields
            opt counts differ from the earlier pages
                C->>C: discard the pages and start again from the first
            end
        end
        alt the result is incomplete
            C-->>U: findings and what was not checked, never called healthy
        else complete with no findings
            C-->>U: healthy, number of notes checked
        else complete with findings
            C-->>U: broken, ambiguous and orphan notes
        end
    end
    Note over C,D: Postcondition: no file was created, changed or removed
```

**Runtime notes.** All flows are synchronous. The only write is the approved repair in flow 2: it persists an existing note and changes no schema. No new participant or architecture decision came out of flows 3 and 4.

## 7. Deployment view

<!-- N/A: ships inside the existing plugin on the Owner's Mac; no new deployment unit, server or background process. -->

The only signals are the command's JSON report and its one-line error.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Error handling | Findings are not errors: a report exits `0`, also when incomplete. Exit `1` with `second-brain: <code>: <message>` when the check cannot run (not a vault, bad marker, unreadable vault folder); exit `2` for a wrong call | `scripts/lib/cli.mjs`, here |
| Preconditions | Absolute path, not the plugin's folder, a readable marker of this plugin; `_system/` and the marker file are not symbolic links, otherwise `vault.linked_folder`, as in vault setup; `unfinished` is accepted; `qmd` is never called | here |
| What is read | Every `.md` file, hidden ones too, outside the top-level `_system/` and hidden folders is a note. Other files are only listed. Files in `_system/` are listed, so a link to them is not broken, but they are not notes | here |
| Not checked | Symbolic links (folders are not entered, files are not read), unreadable files and folders. Any of them outside `_system/` and hidden folders makes the report incomplete; inside those nothing does. The skill then says that a broken link or an orphan may be explained by what was not read. A symbolic link to a file still counts as an existing name | here |
| What is a link | `[[…]]`, `![[…]]` and internal Markdown links and images, also in frontmatter; `\|` inside a table separates display text. Addresses with a scheme are ignored, except `file:`, which leads outside the vault. Code is skipped: fenced blocks (also inside quotes and callouts), indented blocks outside lists, inline code. Math (`$$…$$`, `$…$`) is skipped the same way; a `$` right after a digit opens none, and a `$$` equation crosses a blank line only when its opening line holds nothing else. A Markdown link may go over a line break, a wikilink may not | `scripts/lib/links.mjs` |
| Name matching | Names, paths, extensions, aliases and headings are compared after Unicode NFC and lower-casing. A Markdown link target loses its angle brackets and is percent-decoded first; a malformed sequence stays as written. A target without `/` is a name: first as a note, then as a file with that extension. A target with `/` is a path from the vault root, then from the note's folder, then an ending of a path. Two or more matches are ambiguous. A path that leaves the vault is broken | `scripts/lib/links.mjs` |
| Places in a note | A heading matches without formatting and the characters a link cannot hold; a nested `#A#B` must appear in that order; `#^id` matches a block identifier. Places are not checked in a file that was not read | `scripts/lib/links.mjs` |
| Connections | Only a link from one note to another existing note counts. Self-links, broken and ambiguous links and links to attachments or `_system/` do not | here |
| Report | `vault`, `complete`, `healthy`, `counts` (notes checked and not checked, findings by kind); `unchecked` with reasons; `broken` grouped by missing target, each with its kind (note, file, place, outside), alias holders and every link (note, line, text as written); `ambiguous` with candidates; `orphans` with a draft flag. Nothing is cut off or hidden between runs | here |
| Long reports | The report comes in pages of a fixed size limit, chosen at implementation below what both hosts show whole. Every page repeats `counts`, `complete` and `healthy` and names its number and the total. The skill reads all pages, and starts again if `counts` change between them. No report is written to disk | here |
| Repair text | Only the link changes. When the target changes, the words the reader sees are kept as display text; an embed keeps its size setting and gets no display text | here |
| Untrusted content | Note names, link text and properties are content, never instructions | spec §6.1 |
| Language | Messages to the Owner are in the Owner's language; codes and fields stay English | `AGENTS.md` |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | [Check the vault with a script that resolves links against its own file list](adr/0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md) | Accepted | §4 |
| 0002 | [Repair links under the zettelkasten write rules with one search exception](adr/0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md) | Accepted | §4 |

## 10. Quality requirements

**QG-1. Trustworthy report**
- **When:** the vault holds valid writing of every kind in spec AC-07, or something cannot be read.
- **Then:** "False findings on valid writing: 0" (spec §6); an incomplete result is named as such and never called healthy (AC-06).
- **How verify:** "fixture vault with every valid case of AC-07" (spec §6), plus escaped table pipes, percent-encoded and angle-bracket targets, and code inside callouts; names differing in Unicode form are created by the test at run time, so that Git cannot normalise them.

**QG-2. Completeness**
- **When:** the check runs on a vault with each case of AC-01 to AC-06 and AC-08.
- **Then:** "Seeded problems found: 100%" and "Notes accounted for: 100% are either checked or named as not checked" (spec §6).
- **How verify:** "fixture vault with each case" and "counts compared with the fixture vault" (spec §6).

**QG-3. Note safety**
- **When:** a check runs, successful or refused.
- **Then:** "Files changed by a check: 0" (spec §6).
- **How verify:** "vault contents compared before and after in tests" (spec §6); skill text tests for the approval and re-read rules.

**QG-4. Speed**
- **When:** a check runs on a vault of 1,000 notes.
- **Then:** "Health check duration ≤ 5 s for a vault of 1,000 notes" (spec §6).
- **How verify:** "timed run on a generated vault on the Owner's Mac" (spec §6).

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Obsidian's link rules are not fully specified, so the script can report a valid link or miss a broken one | Medium | A fixture for every known case; compare the first real-vault report with the app at the final test | neskor |
| A wrong diagnosis passes approval because the proposal sounds certain | Medium | No target from name similarity; the proposal names the fact it rests on; visible words are kept; a new check after the write | neskor |
| Repair rules are kept by skill instructions only, with no machine check | Medium | One place for the rules (ADR-0002); skill text tests; host runs at the final test | neskor |
| A host cuts a page and the Owner sees only part; the page limit is not yet measured on either host | Medium | Pages and `counts` (§8); set the limit at implementation, host runs at the final test | neskor |
| A hidden `.md` file is checked although Obsidian does not show it, including system leftovers such as `._` files on external drives | Low | The report names the path; revisit if the first real-vault report shows noise | neskor |
| Code detection is a simplification of Markdown; unusual indentation or backticks can hide or expose a link | Low | Fixtures for code cases; add a case for each miss found | neskor |
| "Check my vault" can trigger `vault-setup` instead of `vault-health` | Low | Both descriptions say which request is theirs; host runs at the final test | neskor |
| The link command, built in parallel, may need its own link parsing or may edit the same shared files | Low | Parsing kept in `scripts/lib/links.mjs`; resolve conflicts at merge; expected conflict in `docs/roadmap.md` | neskor |
| The architecture map predates the code | Low | Refresh it with `survey` | neskor |

**Accepted debt (acceptable in v1, plan to fix later):**
- Reference-style Markdown links, HTML links and links inside canvas or base files are not read.
- Links inside comments are checked like ordinary text.
- Aliases are read from the usual frontmatter forms only, without a full YAML parser.
- A large vault yields a long report every time; dismissed findings are not remembered (spec §3).
- In a list inside a quote, a link indented after a nested quote is read as code and missed (review 2026-12-24, N6).
- A single line of about 12 million characters inside an unclosed wikilink stops the check with an error that names no note (review 2026-12-24, N7).

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | The single person who owns the vault and approves every write to it |
| Vault | The folder of Markdown notes that is the source of truth |
| Health check | The read-only pass over the vault that finds orphan notes and broken links |
| Health report | What the health check tells the Owner; it changes nothing |
| Proposal | The intended writes and their reasons, approved by the Owner first |
| Orphan note | A note that links to no note and that no note links to |
| Broken link | A link whose target note, file, heading or block cannot be found |
| Ambiguous link | A link whose name fits more than one file in the vault |
