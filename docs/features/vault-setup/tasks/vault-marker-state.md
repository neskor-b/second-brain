---
id: T2
title: "Add the vault marker and vault detection library"
layer: "domain"
deps: []
blocks: ["T4", "T6"]
acs: ["AC-06", "AC-08"]
files_hint: ["scripts/lib/vault-state.mjs", "tests/vault-state.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T2 — Add the vault marker and vault detection library

## Place in the sequence

- **Blocked by:** none · **Blocks:** T4 — Add the read-only `vault.mjs plan` command, T6 — Add `qmd.mjs check` for prerequisites, models and index · **Wave:** 1, nothing to wait for.
- **Lane:** own lane.

## Why (user story)

> **As a** Owner
> **I want** to run setup again on my vault
> **So that** an interrupted, moved or incomplete vault works again without losing my files
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task gives every command one way to recognise a vault and to record whether it is ready.

## Inlined context

> | Vault marker | `_system/vault.json` with plugin name, format number and state (`unfinished` or `ready`); written first; every trial writes `unfinished` before its sample; only a passed trial writes `ready`, and only when the agreements and style profile files exist (their content is not judged, spec §5 AC-13) | here, `scripts/lib/vault-state.mjs` |
>
> — `sad.md §8, row «Vault marker», abridged` · full text: [sad.md](../sad.md)

> | Folder rules | Empty means nothing visible; `.DS_Store`, `.obsidian` and `.git` are ignored; a folder inside a marked vault is refused | spec §5 AC-01, AC-05, AC-06 |
>
> — `sad.md §8, row «Folder rules», abridged` · full text: [sad.md](../sad.md)

> | `vault.bad_marker` | marker file cannot be parsed or has an unknown format number | 1 |
> | `vault.nested` | inside a marked vault; the message names that vault | 1 |
>
> — `contracts/cli.md «vault.mjs plan», error table, abridged` · full text: [contracts/cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The marker is `_system/vault.json` with keys `plugin` (`"second-brain"`), `format` (`1`) and `state`; the key names are fixed by this breakdown.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-06 (US-01) — domain invariant violation

> **Given** the chosen folder lies inside a vault that carries the plugin's vault marker
> **When** the Owner runs vault setup on it
> **Then** setup refuses and names the vault that already contains the folder
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-08 (US-04) — error

> **Given** setup is interrupted or a model download fails
> **When** the Owner looks at the result
> **Then** the vault carries its marker in an unfinished state, written before anything else, running setup again continues from there, the reason is reported whenever setup could catch the failure, and other actions do not accept the vault until it is ready
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Read and write the marker, creating `_system/` if needed; write through a temporary file and rename so a killed run never leaves a half marker — `scripts/lib/vault-state.mjs`
- [ ] Report «is a vault», «unreadable or unknown format» and the nearest enclosing marked vault of a path that may not exist yet — same file
- [ ] Cover each with temporary folders — `tests/vault-state.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Marker is not JSON or has an unknown format number | A distinct result that callers map to `vault.bad_marker` |
| Chosen path does not exist yet, inside a marked vault | The enclosing vault is still found |
| A `vault.json` written by something else | Not treated as this plugin's marker |

## Definition of Done

- [ ] `node --test tests/vault-state.test.mjs` passes
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
