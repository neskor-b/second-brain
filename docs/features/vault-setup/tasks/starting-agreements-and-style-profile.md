---
id: T9
title: "Write the starting vault agreements and style-profile skeleton"
layer: "docs"
deps: []
blocks: ["T10"]
acs: ["AC-01", "AC-11", "AC-12", "AC-13"]
files_hint: ["skills/vault-setup/references/", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T9 — Write the starting vault agreements and style-profile skeleton

## Place in the sequence

- **Blocked by:** none · **Blocks:** T10 — Write the `vault-setup` skill that runs check, propose, apply, prove, report · **Wave:** 1, nothing to wait for.
- **Lane:** own lane.

## Why (user story)

> **As a** Owner
> **I want** to turn an empty folder into a vault
> **So that** I can start writing notes without assembling the structure myself
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task supplies the English sources the skill renders into the Owner's language.

## Inlined context

> | Language | Agreements and style profile are written by the skill in the conversation language; folder names and machine fields stay English | spec §5 AC-01, AC-12 |
> | Agreements check | The skill compares an existing file with the starting rules and names what is missing; it never edits it and it does not block readiness | spec §5 AC-13 |
>
> — `sad.md §8, rows «Language», «Agreements check», abridged` · full text: [sad.md](../sad.md)

> - **Note IDs:** each note's `id` is a UUID generated once and preserved through revisions and renames.
>
> — `AGENTS.md «Conventions», Note IDs, abridged` · full text: [AGENTS.md](../../../../AGENTS.md)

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

### AC-11 (US-01) — happy path

> **Given** setup has created a vault
> **When** the Owner opens the vault agreements
> **Then** they state that the Owner explains a thought first by default, that every write needs an approved short proposal, that direct authoring is allowed only after 10 accepted notes grounded in the Owner's own explanations, and that each note carries at least an identifier, a type and a status
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-12 (US-01) — happy path

> **Given** the Owner talks to the agent in a particular language
> **When** setup creates the vault agreements and the style profile
> **Then** both are written in that language, and no language is fixed in advance by the plugin
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

### AC-13 (US-04) — error

> **Given** a vault whose existing agreements file is empty, cut off or lacks some of the starting rules
> **When** the Owner runs vault setup again
> **Then** setup leaves the file unchanged, names what is missing compared with the starting rules, and this alone does not stop the vault from being ready; a missing agreements file is created anew after approval, in the language of the current conversation
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Write the agreements as a short list of separately checkable starting rules — `skills/vault-setup/references/agreements.md`
- [ ] Write the style profile with empty sections and an accepted-notes count of 0, no questionnaire — `skills/vault-setup/references/style-profile.md`
- [ ] Assert each AC-11 rule and the zero count are present — `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Rendering into another language | Folder names and machine fields stay English |
| Later comparison with an edited file | Each starting rule can be named on its own |

## Definition of Done

- [ ] `node --test tests/skill-references.test.mjs` passes
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
