---
id: T4
title: "Add the health command: preconditions, vault walk and unchecked files"
layer: "app"
deps: []
blocks: ["T5", "T9"]
acs: ["AC-06", "AC-13", "AC-14", "AC-15"]
files_hint: ["scripts/health.mjs", "tests/health.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Add the health command: preconditions, vault walk and unchecked files

## Place in the sequence

- **Blocked by:** — · **Blocks:** T5 — Report broken and ambiguous links, T9 — Add the vault-health skill that runs the check and presents the report · **Wave:** 1.
- **Lane:** shares `scripts/health.mjs` with T5, T6, T7; `tests/health.test.mjs` with T5, T6, T7, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** the check to change nothing and to work only on my Second Brain vault
> **So that** I can run it at any moment without risk
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task creates the command that reads the vault safely and says what it could not read.

## Inlined context

> | Preconditions | Absolute path, not the plugin's folder, a readable marker of this plugin; `_system/` and the marker file are not symbolic links, otherwise `vault.linked_folder`, as in vault setup; `unfinished` is accepted; `qmd` is never called | here |
>
> — `sad.md §8, «Preconditions» row, verbatim` · full text: [sad.md](../sad.md)

> | What is read | Every `.md` file, hidden ones too, outside the top-level `_system/` and hidden folders is a note. Other files are only listed. Files in `_system/` are listed, so a link to them is not broken, but they are not notes | here |
>
> — `sad.md §8, «What is read» row, verbatim` · full text: [sad.md](../sad.md)

> | Not checked | Symbolic links (folders are not entered, files are not read), unreadable files and folders. Any of them outside `_system/` and hidden folders makes the report incomplete; inside those nothing does. The skill then says that a broken link or an orphan may be explained by what was not read. A symbolic link to a file still counts as an existing name | here |
>
> — `sad.md §8, «Not checked» row, verbatim` · full text: [sad.md](../sad.md)

> | Error handling | Findings are not errors: a report exits `0`, also when incomplete. Exit `1` with `second-brain: <code>: <message>` when the check cannot run (not a vault, bad marker, unreadable vault folder); exit `2` for a wrong call | `scripts/lib/cli.mjs`, here |
>
> — `sad.md §8, «Error handling» row, verbatim` · full text: [sad.md](../sad.md)

> Only `_system` and the marker file are refused as links. A linked area such as `notes/`, which
> `vault.mjs` and `qmd.mjs` refuse, is not entered here and is reported in `unchecked` (SAD §8).
>
> — `contracts/cli.md §Errors, verbatim` · full text: [cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Code | When | Exit | What the skill does |
> |---|---|---|---|
> | `vault.bad_path` | not absolute, inside the plugin's folder, or a file | 1 | reports it |
> | `vault.not_vault` | no marker of this plugin, also when the folder does not exist | 1 | explains and offers vault setup (AC-14) |
> | `vault.bad_marker` | the marker cannot be parsed or has an unknown format | 1 | explains and offers vault setup |
> | `vault.linked_folder` | `_system` or the marker file is a symbolic link | 1 | explains and offers vault setup |
> | `vault.unreadable` | the vault folder itself cannot be read | 1 | reports why the check could not run |
> | `cli.usage` | no `<vault>`, unknown flag, or `--page` without an integer ≥ 1 | 2 | reports it |
>
> — `contracts/cli.md §Errors, error table, verbatim` · full text: [cli.md](../contracts/cli.md)

> ```text
> node <plugin-root>/scripts/health.mjs <vault> [--page N]
> ```
>
> — `contracts/cli.md §Command, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-06 — error, partial reading

> **Given** a file inside the checked part of the vault cannot be read, or a folder there is a symbolic link and is not entered
> **When** the Owner asks for a health check
> **Then** the report names what was not checked, says the result is incomplete, and does not call the vault healthy; the system folder and hidden folders are never checked and do not make a result incomplete
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — authorization, check is read-only

> **Given** the Owner asked only for a health check
> **When** the check finishes
> **Then** no file in the vault has been created, changed or removed
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — authorization, not our vault

> **Given** the chosen folder is not a Second Brain vault
> **When** the Owner asks for a health check
> **Then** the agent refuses, explains why and offers vault setup
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

### AC-15 — cross-context, search not ready

> **Given** the vault is unfinished, so related-note search is not proven
> **When** the Owner asks for a health check
> **Then** the check runs in full, because it does not depend on search
>
> — `spec.md §5, AC-15, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Create `scripts/health.mjs` using `runMain`, `CliError`, `printJson`, `vaultPath` and `readMarker`; do not change `scripts/lib/vault-state.mjs`
- [ ] Refuse with the codes above; do not use `linkedPath`, which also refuses linked areas
- [ ] Walk the vault without following symbolic links; list every file, read every note, record unchecked entries
- [ ] Print `vault`, `complete`, `counts.notes`, `counts.unchecked` and `unchecked`
- [ ] Write `tests/health.test.mjs` using `tests/helpers/vault.mjs`, with a before-and-after snapshot

## Edge cases

| Case | Behaviour |
|---|---|
| Folder does not exist or has no marker | `vault.not_vault`, exit 1 |
| Vault folder unreadable | `vault.unreadable`, exit 1 |
| `notes/` is a symbolic link | Not entered, listed in `unchecked` |
| Unreadable file in `_system/` or a hidden folder | Result stays complete |
| `unfinished` vault | Checked in full, `qmd` never run |
| `--page 0` or unknown flag | `cli.usage`, exit 2 |

## Definition of Done

- [ ] `tests/health.test.mjs` passes for every error code, the unchecked cases and an unchanged vault snapshot after success and refusal.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
