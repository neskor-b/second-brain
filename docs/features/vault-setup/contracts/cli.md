---
status: Draft
feature: vault-setup
surface: cli
updated_at: "2026-12-22"
---

# CLI contract — vault-setup

The interface between the `vault-setup` skill and the plugin's two scripts. The Owner never types
these commands: the skill runs them, explains the results and gets approval (SAD §4, ADR-0002).

No schema exists for this plugin (no datastore, no migrations), so fields are derived from the spec,
the SAD §6 flows and §8 conventions, and the three ADRs. Origins are listed in
[`api-sync-report.md`](./api-sync-report.md).

## Common rules

- Invocation: `node <plugin-root>/scripts/<script>.mjs <command> <vault> [flags]`; a skill uses
  `../../scripts/<script>.mjs`.
- `<vault>` is the chosen folder as an explicit absolute path. The current folder is never used.
  A relative path, or a folder inside the plugin's own, is refused.
- Success: one JSON object on stdout, exit `0`.
- Failure: nothing on stdout, one line `second-brain: <code>: <message>` on stderr, non-zero exit.
  Exit `2` for wrong usage (`cli.usage`), `1` for everything else. Progress lines on stderr (only
  `download`, `rebuild`, `trial`) start with `second-brain: progress:` and are not errors.
- The skill stops on any non-zero exit and reports the message. There is no fallback.
- No command asks a question or reads stdin. Approval belongs to the skill.
- QMD is run only by `qmd.mjs`, only inside an accepted vault whose `.qmd/index.yml` is identical to
  the generated one, with `QMD_TRUST_LOCAL_CONFIG=1` and with variables that redirect the config,
  index or models removed. The exceptions are `qmd --version`, which reads no vault, and the model
  download below.

Both scripts refuse with `vault.linked_folder` when `.qmd`, `.qmd/index.sqlite`, `_system` or an
area is a symbolic link. An index that holds a collection other than the generated one counts as
`unreadable` in `check`, and `trial` refuses it with `index.foreign_collections` before running QMD.

## Commands

| Command | Writes | Needs approval | Story / AC |
|---|---|---|---|
| `qmd.mjs version` | nothing | no | existing |
| `qmd.mjs check <vault>` | nothing | no | US-05, US-02 · AC-09, AC-07 |
| `vault.mjs plan <vault>` | nothing | no | US-03, US-01 · AC-04, AC-05, AC-06 |
| `vault.mjs apply <vault>` | marker, areas, search settings | yes | US-01, US-04 · AC-01, AC-07, AC-08 |
| `qmd.mjs download <vault>` | shared model cache | yes | US-01 · AC-04, AC-08 |
| `qmd.mjs rebuild <vault>` | index, marker | yes | US-04 · AC-07 |
| `qmd.mjs trial <vault>` | marker, index, temporary sample | no (part of the approved run or a check) | US-02 · AC-02, AC-03 |

Order of a run: `check` → `plan` → proposal → `apply` → agreements and style profile (written by the
skill) → `download` → `rebuild` → `trial`. `trial` always runs after an approved or approval-free run. `apply` runs whenever the Owner approved
anything, even when the structure needs nothing, so the marker is `unfinished` before a download or
rebuild (AC-08). Other steps with nothing to do are skipped.

**Declined proposal:** the skill runs no further command, so nothing is created, changed or
downloaded (AC-04). A vault that was `ready` stays `ready`, even with differing settings or a
wrong-model index. The protection is at search time (below). Decided by the owner, 2026-12-22.

---

## `qmd.mjs check <vault>`

Reports prerequisites, models and index. Read-only, downloads nothing. It reads the index file
directly and does **not** run QMD inside `<vault>`, because the folder is not yet accepted
(SAD §6 note).

```json
{
  "prerequisites": { "ok": true, "missing": [] },
  "models": { "missing": ["embed", "rerank", "expand"], "downloadBytes": 2560000000 },
  "index": "absent"
}
```

| Field | Type | Values |
|---|---|---|
| `prerequisites.ok` | boolean | `false` stops the run before any proposal (AC-09) |
| `prerequisites.missing[]` | `{ name, howToGet }` | `name`: `node` (< 22.13), `qmd` (not installed, or `--version` fails: `howToGet` then gives the reason), `sqlite` (Homebrew SQLite) |
| `models.missing[]` | array of `embed` \| `rerank` \| `expand` | empty when all three are cached |
| `models.downloadBytes` | integer | expected size of the missing files; `0` when none |
| `index` | string | `absent` \| `ok` \| `unreadable` \| `wrong_model` |

A missing prerequisite is a **result** (exit `0`), not an error.

```json
{ "prerequisites": { "ok": false, "missing": [ { "name": "qmd", "howToGet": "npm install -g @tobilu/qmd" } ] }, "models": null, "index": null }
```

Errors: `vault.bad_path`.

## `vault.mjs plan <vault>`

Inspects the folder and returns what setup would do to the structure. Read-only.

```json
{
  "vault": "/Users/<user>/vault",
  "kind": "new",
  "state": null,
  "create": ["_system/vault.json", "notes/", "maps/", "sources/", "attachments/", "_system/", ".qmd/index.yml"],
  "settings": { "action": "create", "diff": null },
  "agreements": { "path": "_system/<agreements file>", "exists": false },
  "styleProfile": { "path": "_system/<style profile file>", "exists": false }
}
```

| Field | Type | Values |
|---|---|---|
| `kind` | string | `new` (empty or not yet existing) \| `existing` (has the marker) |
| `state` | string \| null | marker state: `unfinished` \| `ready`; `null` when `new` |
| `create[]` | array of relative paths | only what is missing; marker first |
| `settings.action` | string | `none` \| `create` \| `rewrite` |
| `settings.diff` | string \| null | the change to hand-edited settings, shown in the proposal (AC-07) |
| `agreements.exists`, `styleProfile.exists` | boolean | existence only; content is judged by the skill (AC-13) |

The exact file names of the agreements and style profile are not fixed by any input (OQ-2 in the
report).

The skill builds the proposal from `create`, `settings`, the two `exists` flags and the output of
`check`. Approval is needed only if something would be created, rewritten, rebuilt or downloaded.

| Error code | When | Exit |
|---|---|---|
| `vault.bad_path` | not absolute, inside the plugin's folder, or a file | 1 |
| `vault.not_empty` | visible content and no marker (`.DS_Store`, `.obsidian`, `.git` ignored) | 1 |
| `vault.nested` | inside a marked vault; the message names that vault | 1 |
| `vault.bad_marker` | marker file cannot be parsed or has an unknown format number | 1 |
| `vault.settings_differ` | `.qmd/index.yaml` exists; QMD would read it before the generated `index.yml`, and setup never removes a file, so the Owner removes it | 1 |

```text
second-brain: vault.nested: folder is inside the vault /Users/<user>/vault
```

## `vault.mjs apply <vault> [--rewrite-settings]`

Re-inspects the folder (same refusals as `plan`), then writes the marker as `unfinished` **before any
other change**, then adds missing areas and search settings. It never writes notes, agreements or the
style profile, and never removes a file. Running it twice is safe.

`--rewrite-settings` is passed only after the Owner approved the shown diff.

```json
{ "vault": "/Users/<user>/vault", "state": "unfinished", "created": ["_system/vault.json", "notes/", ".qmd/index.yml"], "rewritten": [] }
```

Errors: all of `plan`, plus `vault.settings_differ` (settings differ and `--rewrite-settings` was not
passed; nothing is changed) and `vault.write_failed`.

```text
second-brain: vault.settings_differ: .qmd/index.yml differs from the generated settings
```

## `qmd.mjs download <vault>`

Downloads the missing models into the machine's shared cache. Writes a progress or waiting line to
stderr at least every 60 s. It can outlast a host's command limit, so the skill runs it in the
background; running it again continues the setup.

Each missing model is pulled on its own, from a temporary folder whose generated settings name that
model in one role and a local placeholder file in the other two: `qmd pull` deletes a cached model
whose version it cannot confirm, so it is shown no other model and the new one only once. This folder
is the one place besides an accepted vault where QMD runs.

```json
{ "downloaded": ["embed", "rerank", "expand"], "downloadBytes": 2560000000 }
```

Errors: `vault.not_vault`, `vault.settings_differ`, `models.download_failed`. The marker stays
`unfinished`.

```text
second-brain: models.download_failed: could not download the embed model: <reason from qmd>; run setup again
```

## `qmd.mjs rebuild <vault>`

Replaces an `unreadable` or `wrong_model` index. Writes the marker as `unfinished` first. The index
is the plugin's own derived file; no other file is touched.

```json
{ "rebuilt": true }
```

Errors: `vault.not_vault`, `vault.settings_differ`, `models.missing`, `index.rebuild_failed`.

## `qmd.mjs trial <vault>`

The only command that can write `ready` (ADR-0003). Steps: check marker, agreements, style profile and
settings → marker `unfinished` → remove a leftover sample and add a uniquely named one in `notes/` →
index and embed → read which model made the sample's vectors → vector search and full `qmd query` →
remove the sample from disk and index → marker `ready`.

```json
{ "state": "ready", "embeddingModel": "Qwen3-Embedding-0.6B" }
```

| Error code | When | Marker |
|---|---|---|
| `vault.not_vault` | no marker | — |
| `vault.files_missing` | agreements or style profile file missing | unchanged |
| `vault.settings_differ` | settings differ from the generated ones; QMD not run | unchanged |
| `models.missing` | a model is not cached; nothing is downloaded | unchanged |
| `trial.model_not_proven` | message names the invariant "search uses the chosen model" | `unfinished` |
| `trial.search_failed` | indexing fails, or a model fails to load or run | `unfinished` |
| `trial.sample_not_found` | either search misses the sample | `unfinished` |

The sample is removed on every outcome the script can catch; a leftover from a killed run is removed
by the next one.

```text
second-brain: trial.model_not_proven: not ready: the invariant "search uses the chosen model" is not met
```

## Not in this contract

- No search command: it arrives with search-before-create. That command must refuse to search when
  the marker is `unfinished`, the settings differ from the generated ones, **or** the index was built
  with another model (SAD §6 "Search over a ready vault"; AC-03, AC-08, AC-10).
- The text of the agreements and style profile (AC-11, AC-12) is skill content, not an interface.
