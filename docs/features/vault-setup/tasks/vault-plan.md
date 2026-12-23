---
id: T4
title: "Add the read-only `vault.mjs plan` command"
layer: "app"
deps: ["T2", "T3"]
blocks: ["T5"]
acs: ["AC-01", "AC-05", "AC-06", "AC-07", "AC-13"]
files_hint: ["scripts/vault.mjs", "tests/vault.test.mjs", "tests/fixtures/"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Add the read-only `vault.mjs plan` command

## Place in the sequence

- **Blocked by:** T2 — Add the vault marker and vault detection library, T3 — Generate the search settings and run QMD only inside an accepted vault · **Blocks:** T5 — Add `vault.mjs apply` with marker-first repair · **Wave:** 3, after its blockers.
- **Lane:** shares `scripts/vault.mjs` with T5; `tests/vault.test.mjs` with T5; `tests/fixtures/` with T5, T11 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to see what setup will create or change before it happens
> **So that** nothing appears on my disk without my agreement
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task produces the structure part of the proposal the Owner approves, without writing anything.

## Inlined context

> | Vault path | Every command takes the chosen folder as an explicit absolute argument, never the current folder; a folder inside the plugin's own is refused | here |
> | Folder rules | Empty means nothing visible; `.DS_Store`, `.obsidian` and `.git` are ignored; a folder inside a marked vault is refused | spec §5 AC-01, AC-05, AC-06 |
>
> — `sad.md §8, rows «Vault path», «Folder rules», abridged` · full text: [sad.md](../sad.md)

> - Failure: nothing on stdout, one line `second-brain: <code>: <message>` on stderr, non-zero exit.
>   Exit `2` for wrong usage (`cli.usage`), `1` for everything else. Progress lines on stderr (only
>   `download`, `rebuild`, `trial`) start with `second-brain: progress:` and are not errors.
>
> — `contracts/cli.md «Common rules», abridged` · full text: [contracts/cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The agreements and style profile paths are `_system/agreements.md` and `_system/style-profile.md` (fixed by this breakdown; closes OQ-2 of the API sync report).

## API contract

- `vault.mjs plan <vault>` → `vault`, `kind` (`new` \| `existing`), `state` (null \| `unfinished` \| `ready`), `create[]` (only what is missing, marker first), `settings.action` (`none` \| `create` \| `rewrite`), `settings.diff`, `agreements.{path,exists}`, `styleProfile.{path,exists}`.
- Errors (exit 1): `vault.bad_path`, `vault.not_empty`, `vault.nested` (names the vault), `vault.bad_marker`; usage is `cli.usage`, exit 2.

— `contracts/cli.md, command `vault.mjs plan <vault>`, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-01 (US-01) — happy path

> **Given** the Owner has chosen an empty or not yet existing folder; only the .DS_Store file, the .obsidian settings folder and a .git folder are ignored, and any visible file, even the note application's starter note, means the folder is not empty
> **When** the Owner runs vault setup and approves the proposal
> **Then** the vault holds areas named notes, maps, sources and attachments, plus a system area named _system (these names are the same in every language) with the vault agreements, the style profile and the vault marker, and the Owner is told it is ready; a new style profile has empty sections and a count of zero accepted notes, with no questionnaire
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-05 (US-01) — error

> **Given** a folder that has other content and no vault marker
> **When** the Owner runs vault setup there
> **Then** setup refuses, explains why and changes nothing
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-06 (US-01) — domain invariant violation

> **Given** the chosen folder lies inside a vault that carries the plugin's vault marker
> **When** the Owner runs vault setup on it
> **Then** setup refuses and names the vault that already contains the folder
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 (US-04) — happy path

> **Given** a vault with a marker, whether healthy, incomplete, interrupted or moved
> **When** the Owner runs vault setup again
> **Then** setup adds or reconnects only what is missing or wrong, changes no note, agreement or style profile, rewrites only the search settings and index that the plugin itself created (settings the Owner edited by hand only after the proposal has shown that change), and repeats the trial search; a proposal and approval are needed only when something would be created, rewritten or downloaded, otherwise the checks run at once
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-13 (US-04) — error

> **Given** a vault whose existing agreements file is empty, cut off or lacks some of the starting rules
> **When** the Owner runs vault setup again
> **Then** setup leaves the file unchanged, names what is missing compared with the starting rules, and this alone does not stop the vault from being ready; a missing agreements file is created anew after approval, in the language of the current conversation
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add the command, path checks and refusals; areas are `notes/`, `maps/`, `sources/`, `attachments/`, `_system/` — `scripts/vault.mjs`
- [ ] Build the plan from the folder, the marker (T2) and the generated settings (T3) — `scripts/vault.mjs`
- [ ] One case per folder kind, comparing the tree before and after — `tests/vault.test.mjs`, `tests/fixtures/`

## Edge cases

| Case | Behaviour |
|---|---|
| Folder holds only `.DS_Store`, `.obsidian`, `.git` | Planned as `new` |
| Only the note application's starter note | `vault.not_empty` |
| Relative path, a file, or a folder inside the plugin | `vault.bad_path` |
| Healthy vault | `create` is empty, `settings.action` is `none` |

## Definition of Done

- [ ] `node --test tests/vault.test.mjs` passes for new, ignored-only, non-empty, nested, healthy and incomplete folders
- [ ] every plan case leaves the folder byte-identical
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
