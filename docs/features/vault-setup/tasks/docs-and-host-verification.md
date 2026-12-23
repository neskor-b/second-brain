---
id: T12
title: "Update the project conventions and verify timing in both hosts"
layer: "docs"
deps: ["T10", "T11"]
blocks: []
acs: ["AC-01", "AC-02"]
files_hint: ["AGENTS.md", "docs/architecture-map.md", "docs/features/vault-setup/verification.md"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "blocked"
step: "Download visibility check and timed Codex run deferred to roadmap step 9"
---

# T12 — Update the project conventions and verify timing in both hosts

## Place in the sequence

- **Blocked by:** T10 — Write the `vault-setup` skill that runs check, propose, apply, prove, report, T11 — Add real-QMD end-to-end tests for search scope, repair and self-containment · **Blocks:** none · **Wave:** 7, after its blockers.
- **Lane:** own lane.

## Why (user story)

> **As a** Owner
> **I want** setup to prove which search model is in use
> **So that** related thoughts are not silently missed
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task confirms the targets in real use and keeps the written conventions true.

## Inlined context

> - The convention narrows from "scripts only read the vault" to "scripts never write notes; vault setup writes system files after approval". One exception: the trial writes a temporary sample into `notes/` and removes it, also on a repeat run that needs no approval. `AGENTS.md` and the architecture map must be updated.
>
> — `adr/0002 «Consequences», abridged` · full text: [adr/0002](../adr/0002-create-and-repair-vaults-with-a-script-that-plans-then-applies.md)

> - Decision override: agreements and style profile are written in the conversation language, not fixed to Ukrainian — rationale: the Owner's later decision (spec §5 AC-12, `docs/roadmap.md` §Decisions so far) supersedes `AGENTS.md` and the architecture map.
>
> — `sad.md §1, decision override on language, abridged` · full text: [sad.md](../sad.md)

> - **Then:** first run excluding download "≤ 180 s"; repeat run on a healthy vault "≤ 60 s"; "size of the download stated before approval; ≤ 60 s without progress or a waiting notice" (spec §6).
> - **Then:** "setup passes in 2 of 2 hosts: Claude Code and Codex" (spec §6).
>
> — `sad.md §10, QG-4 and QG-5, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 (US-01) — happy path

> **Given** the Owner has chosen an empty or not yet existing folder; only the .DS_Store file, the .obsidian settings folder and a .git folder are ignored, and any visible file, even the note application's starter note, means the folder is not empty
> **When** the Owner runs vault setup and approves the proposal
> **Then** the vault holds areas named notes, maps, sources and attachments, plus a system area named _system (these names are the same in every language) with the vault agreements, the style profile and the vault marker, and the Owner is told it is ready; a new style profile has empty sections and a count of zero accepted notes, with no questionnaire
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 (US-02) — happy path

> **Given** the vault structure has been created
> **When** setup runs the trial search
> **Then** the Owner is told the vault is ready only if a search using every model that a later search needs finds a temporary sample text and the trial proves that the chosen model served it; a failure of any of those models means not ready, and the sample is removed afterwards
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] State the narrowed script rule and the conversation-language rule for agreements and style profile — `AGENTS.md`, `docs/architecture-map.md`
- [ ] Run setup in Claude Code and in Codex on temporary folders; time a first run without download and a repeat run; note the longest silence — `docs/features/vault-setup/verification.md`

## Edge cases

| Case | Behaviour |
|---|---|
| A target is missed | Recorded with the measured value and raised with the owner, not rounded |
| Codex blocks a step | Recorded; the 2 of 2 target is not met |

## Definition of Done

- [ ] `verification.md` records both host runs, both durations (≤ 180 s, ≤ 60 s) and the longest silence (≤ 60 s)
- [ ] `npm run check` passes
- [ ] every Hard Rule inlined above still holds
