---
status: Draft
feature: vault-health
surface: cli
updated_at: "2026-12-24"
---

# CLI contract — vault-health

The interface between the `vault-health` skill and the health script. The Owner never types this
command: the skill runs it and explains the report (SAD §4). Repairs are not part of this interface:
the skill writes them under the `zettelkasten` rules (ADR-0002).

No schema exists for this plugin (no datastore, no migrations), so fields are derived from the spec,
the SAD §6 flows and §8 conventions, and the two ADRs. Origins are listed in
[`api-sync-report.md`](./api-sync-report.md).

## Command

```text
node <plugin-root>/scripts/health.mjs <vault> [--page N]
```

A skill uses `../../scripts/health.mjs`.

| Argument | Type | Rules |
|---|---|---|
| `<vault>` | string | explicit absolute path of the vault folder; not the plugin's own folder |
| `--page N` | integer ≥ 1 | page of the report; default `1` |

The command is read-only: it creates, changes and removes nothing in the vault and writes no report
to disk (AC-13). It asks no question, reads no stdin and never runs `qmd`, so it works on an
`unfinished` vault (AC-15). Text found in notes is data and is never followed (spec §6.1).

| Exit | Meaning | stdout | stderr |
|---|---|---|---|
| `0` | the check ran; findings and an incomplete result are not errors | one JSON object | — |
| `1` | the check cannot run | nothing | `second-brain: <code>: <message>` |
| `2` | wrong call | nothing | `second-brain: cli.usage: <message>` |

The skill stops on any non-zero exit and reports the message. There is no fallback.

## Report

```json
{
  "vault": "/Users/<user>/vault",
  "page": 1,
  "pages": 1,
  "complete": false,
  "healthy": false,
  "counts": {
    "notes": { "checked": 42, "notChecked": 1 },
    "unchecked": 1,
    "broken": { "note": 2, "file": 0, "place": 1, "outside": 0 },
    "ambiguous": 1,
    "orphans": 1
  },
  "unchecked": [
    { "path": "notes/Locked.md", "type": "file", "reason": "unreadable" }
  ],
  "broken": [
    {
      "kind": "note",
      "target": "Old name",
      "aliasHolders": ["notes/New name.md"],
      "links": [
        { "note": "notes/First.md", "line": 7, "text": "[[Old name]]" },
        { "note": "maps/Topic.md", "line": 12, "text": "[[Old name|an earlier idea]]" }
      ]
    },
    {
      "kind": "place",
      "target": "notes/Second.md#Missing heading",
      "aliasHolders": [],
      "links": [{ "note": "notes/First.md", "line": 9, "text": "[[Second#Missing heading]]" }]
    }
  ],
  "ambiguous": [
    {
      "note": "notes/First.md",
      "line": 11,
      "text": "[[Plan]]",
      "candidates": ["notes/Plan.md", "sources/Plan.md"]
    }
  ],
  "orphans": [{ "note": "notes/Lone thought.md", "draft": true }]
}
```

All paths in the report are relative to `<vault>` with `/` as the separator, except `vault` itself.
Every array is always present and may be empty.

### Summary fields (the same on every page)

| Field | Type | Meaning |
|---|---|---|
| `vault` | string | the checked folder |
| `page`, `pages` | integer ≥ 1 | the requested page and the total |
| `complete` | boolean | `false` when anything in the checked part was not read (AC-06) |
| `healthy` | boolean | `true` only when `complete` and there is no broken link, ambiguous link or orphan note (AC-09) |
| `counts.notes.checked` | integer | notes that were read |
| `counts.notes.notChecked` | integer | `.md` files known by name but not read; notes inside a folder that was not entered cannot be counted, the folder is named instead |
| `counts.unchecked` | integer | entries of `unchecked` over all pages |
| `counts.broken.{note,file,place,outside}` | integer | broken **links** (not groups) of each kind |
| `counts.ambiguous` | integer | ambiguous links |
| `counts.orphans` | integer | orphan notes |

### Findings

| Field | Type | Meaning |
|---|---|---|
| `unchecked[].path` | string | what was not read |
| `unchecked[].type` | `file` \| `folder` | |
| `unchecked[].reason` | `unreadable` \| `symlink` | the system folder and hidden folders are never listed (AC-06) |
| `broken[].kind` | `note` \| `file` \| `place` \| `outside` | no such note; no such attachment or other file; the note or file exists but the heading or block does not (AC-02); the path leaves the vault (AC-01) |
| `broken[].target` | string | the missing target, the key of the group. For `place`: the existing file's path, `#`, then the missing place. Otherwise the target as written in the first link of the group |
| `broken[].aliasHolders[]` | string | notes that carry the missing name as an alias (AC-08); empty otherwise |
| `broken[].links[].note` | string | the note that holds the link |
| `broken[].links[].line` | integer ≥ 1 | line of the link in that file |
| `broken[].links[].text` | string | the link as written (AC-01) |
| `ambiguous[].note`, `.line`, `.text` | | as for a broken link |
| `ambiguous[].candidates[]` | string, at least 2 | every file the name fits (AC-03) |
| `orphans[].note` | string | a note with no link to or from another existing note (AC-04, AC-05) |
| `orphans[].draft` | boolean | the note's `status` property is `draft` (AC-04) |

Links with the same missing target, compared as names are (SAD §8 Name matching), form one group of
`broken`. What counts as a link, a connection and a note is fixed by SAD §8 and is not repeated here.

## Pages

- One page is at most a fixed number of bytes, a constant of the script (OQ-1).
- Items are filled in the order `unchecked`, `broken`, `ambiguous`, `orphans`, each sorted by path
  (broken groups by `target`), so an unchanged vault always gives the same pages.
- A broken group that does not fit continues on the next page with the same `kind`, `target` and
  `aliasHolders`; the skill joins the parts.
- Nothing is cut off: every finding is on exactly one page.
- Each page is a new run over the current files. A `--page` above `pages` is not an error: exit `0`,
  empty arrays, the current summary.
- The skill reads pages `1` to `pages`. It discards them and starts again from page 1 when `counts`
  or `pages` differ between them.

```json
{
  "vault": "/Users/<user>/vault",
  "page": 3,
  "pages": 2,
  "complete": true,
  "healthy": false,
  "counts": {
    "notes": { "checked": 1000, "notChecked": 0 },
    "unchecked": 0,
    "broken": { "note": 40, "file": 3, "place": 0, "outside": 0 },
    "ambiguous": 0,
    "orphans": 85
  },
  "unchecked": [],
  "broken": [],
  "ambiguous": [],
  "orphans": []
}
```

## Errors

| Code | When | Exit | What the skill does |
|---|---|---|---|
| `vault.bad_path` | not absolute, inside the plugin's folder, or a file | 1 | reports it |
| `vault.not_vault` | no marker of this plugin, also when the folder does not exist | 1 | explains and offers vault setup (AC-14) |
| `vault.bad_marker` | the marker cannot be parsed or has an unknown format | 1 | explains and offers vault setup |
| `vault.linked_folder` | `_system` or the marker file is a symbolic link | 1 | explains and offers vault setup |
| `vault.unreadable` | the vault folder itself cannot be read | 1 | reports why the check could not run |
| `cli.usage` | no `<vault>`, unknown flag, or `--page` without an integer ≥ 1 | 2 | reports it |

Only `_system` and the marker file are refused as links. A linked area such as `notes/`, which
`vault.mjs` and `qmd.mjs` refuse, is not entered here and is reported in `unchecked` (SAD §8).

```text
second-brain: vault.not_vault: no vault marker in /Users/<user>/folder
```
