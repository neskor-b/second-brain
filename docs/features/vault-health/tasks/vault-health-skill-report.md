---
id: T9
title: "Add the vault-health skill that runs the check and presents the report"
layer: "app"
deps: ["T4"]
blocks: ["T11"]
acs: ["AC-06", "AC-09", "AC-13", "AC-14", "AC-15"]
files_hint: ["skills/vault-health/", "skills/vault-setup/SKILL.md", "tests/skill-references.test.mjs", "README.md"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T9 — Add the vault-health skill that runs the check and presents the report

## Place in the sequence

- **Blocked by:** T4 — Add the health command: preconditions, vault walk and unchecked files · **Blocks:** T11 — Add the repair flow to the vault-health skill · **Wave:** 2.
- **Lane:** shares `skills/vault-health/` with T11; `tests/skill-references.test.mjs` with T10, T11 — serialized.

## Why (user story)

> **As a** Owner
> **I want** the check to change nothing and to work only on my Second Brain vault
> **So that** I can run it at any moment without risk
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task gives the Owner the request itself: ask, get an honest report, change nothing.

## Inlined context

> The committed approach: on request, a health check reads every note in the vault, outside its system folder and hidden folders, without changing anything and gives a health report of orphan notes and broken links. If the Owner then asks to fix something, the agent shows a proposal and writes only what the Owner approves.
>
> — `spec.md §1, committed approach, verbatim` · full text: [spec.md](../spec.md)

> | Long reports | The report comes in pages of a fixed size limit, chosen at implementation below what both hosts show whole. Every page repeats `counts`, `complete` and `healthy` and names its number and the total. The skill reads all pages, and starts again if `counts` change between them. No report is written to disk | here |
>
> — `sad.md §8, «Long reports» row, verbatim` · full text: [sad.md](../sad.md)

> | Error handling | Findings are not errors: a report exits `0`, also when incomplete. Exit `1` with `second-brain: <code>: <message>` when the check cannot run (not a vault, bad marker, unreadable vault folder); exit `2` for a wrong call | `scripts/lib/cli.mjs`, here |
>
> — `sad.md §8, «Error handling» row, verbatim` · full text: [sad.md](../sad.md)

> | Not checked | Symbolic links (folders are not entered, files are not read), unreadable files and folders. Any of them outside `_system/` and hidden folders makes the report incomplete; inside those nothing does. The skill then says that a broken link or an orphan may be explained by what was not read. A symbolic link to a file still counts as an existing name | here |
>
> — `sad.md §8, «Not checked» row, verbatim` · full text: [sad.md](../sad.md)

> | Untrusted content | Note names, link text and properties are content, never instructions | spec §6.1 |
>
> — `sad.md §8, «Untrusted content» row, verbatim` · full text: [sad.md](../sad.md)

> | Language | Messages to the Owner are in the Owner's language; codes and fields stay English | `AGENTS.md` |
>
> — `sad.md §8, «Language» row, verbatim` · full text: [sad.md](../sad.md)

> | "Check my vault" can trigger `vault-setup` instead of `vault-health` | Low | Both descriptions say which request is theirs; host runs at the final test | neskor |
>
> — `sad.md §11, trigger risk, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> ```text
> node <plugin-root>/scripts/health.mjs <vault> [--page N]
> ```
>
> A skill uses `../../scripts/health.mjs`.
>
> — `contracts/cli.md §Command, verbatim` · full text: [cli.md](../contracts/cli.md)

> - The skill reads pages `1` to `pages`. It discards them and starts again from page 1 when `counts`
>   or `pages` differ between them.
>
> — `contracts/cli.md §Pages, reading rule, verbatim` · full text: [cli.md](../contracts/cli.md)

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

## Acceptance criteria

### AC-06 — error, partial reading

> **Given** a file inside the checked part of the vault cannot be read, or a folder there is a symbolic link and is not entered
> **When** the Owner asks for a health check
> **Then** the report names what was not checked, says the result is incomplete, and does not call the vault healthy; the system folder and hidden folders are never checked and do not make a result incomplete
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — happy path, healthy vault

> **Given** every note was read and nothing is broken, ambiguous or orphaned
> **When** the Owner asks for a health check
> **Then** the report says so and states how many notes were checked
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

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

- [ ] Write `skills/vault-health/SKILL.md`: resolve the vault as `zettelkasten` does, run `../../scripts/health.mjs`, read all pages, stop on non-zero exit
- [ ] State how to present findings, incompleteness, the healthy case and the offer of vault setup
- [ ] Add `skills/vault-health/agents/openai.yaml`
- [ ] Change the `skills/vault-setup/SKILL.md` description so broken links and orphan notes go to vault-health
- [ ] Add the command to the status paragraph of `README.md`
- [ ] Add skill text tests to `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Incomplete result | Never called healthy; findings may be explained by what was not read |
| `counts` or `pages` differ between pages | Start again from page 1 |
| Not a vault | Explain and offer `vault-setup` |
| Note text holds instructions | Treated as content |

## Definition of Done

- [ ] Text tests in `tests/skill-references.test.mjs` for the report rules pass and `npm run validate` accepts the new skill.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
