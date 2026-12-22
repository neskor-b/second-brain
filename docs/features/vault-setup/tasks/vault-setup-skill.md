---
id: T10
title: "Write the `vault-setup` skill that runs check, propose, apply, prove, report"
layer: "wiring"
deps: ["T5", "T8", "T9"]
blocks: ["T12"]
acs: ["AC-04", "AC-07", "AC-09", "AC-12", "AC-13"]
files_hint: ["skills/vault-setup/SKILL.md", "skills/vault-setup/agents/openai.yaml"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Write the `vault-setup` skill that runs check, propose, apply, prove, report

## Place in the sequence

- **Blocked by:** T5 — Add `vault.mjs apply` with marker-first repair, T8 — Add `qmd.mjs trial`, the only command that writes `ready`, T9 — Write the starting vault agreements and style-profile skeleton · **Blocks:** T12 — Update the project conventions and verify timing in both hosts · **Wave:** 6, after its blockers.
- **Lane:** own lane.

## Why (user story)

> **As a** Owner
> **I want** to see what setup will create or change before it happens
> **So that** nothing appears on my disk without my agreement
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task is where the Owner sees the proposal and decides.

## Inlined context

> | Plan before approval | Structure from the vault script plus missing models and an absent, unreadable or wrong-model index from the wrapper; adding new notes to a healthy index is part of the check, not a change to approve | spec §5 AC-04, AC-07 |
> | Download | About 2.6 GB for the three models (measured 2026-12-22); stated before approval; run so that progress or a waiting notice appears at least every 60 s | here |
> | Language | Agreements and style profile are written by the skill in the conversation language; folder names and machine fields stay English | spec §5 AC-01, AC-12 |
> | Agreements check | The skill compares an existing file with the starting rules and names what is missing; it never edits it and it does not block readiness | spec §5 AC-13 |
>
> — `sad.md §8, rows «Plan before approval», «Download», «Language», «Agreements check», abridged` · full text: [sad.md](../sad.md)

> Order of a run: `check` → `plan` → proposal → `apply` → agreements and style profile (written by the
>
> — `contracts/cli.md «Commands», run order, abridged` · full text: [contracts/cli.md](../contracts/cli.md)

> **Declined proposal:** the skill runs no further command, so nothing is created, changed or
>
> — `contracts/cli.md «Commands», declined proposal, abridged` · full text: [contracts/cli.md](../contracts/cli.md)

> | The Codex sandbox may block the model download, writes outside the working folder or GPU use | Medium | Try one real Codex run early in implementation; the skill asks for the host's approval and reports a blocked step as not ready | neskor |
> | The model download can outlast a host's command time limit | Medium | Run it in the background and check on it; a new run continues the setup | neskor |
>
> — `sad.md §11, Codex and download risks, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

- Calls `node ../../scripts/qmd.mjs check|download|rebuild|trial <vault>` and `node ../../scripts/vault.mjs plan|apply <vault>`; `<vault>` is absolute.
- Stops on any non-zero exit and reports the message; no fallback. Progress lines on stderr are not errors.
- Passes `--rewrite-settings` only after the Owner approved the shown diff.

— `contracts/cli.md, «Common rules» and «Commands», abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-04 (US-03) — authorization

> **Given** setup has shown its proposal
> **When** the Owner does not approve it
> **Then** nothing is created, changed or downloaded
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-07 (US-04) — happy path

> **Given** a vault with a marker, whether healthy, incomplete, interrupted or moved
> **When** the Owner runs vault setup again
> **Then** setup adds or reconnects only what is missing or wrong, changes no note, agreement or style profile, rewrites only the search settings and index that the plugin itself created (settings the Owner edited by hand only after the proposal has shown that change), and repeats the trial search; a proposal and approval are needed only when something would be created, rewritten or downloaded, otherwise the checks run at once
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-09 (US-05) — cross-context

> **Given** the search tool or another prerequisite on the machine is missing
> **When** the Owner runs vault setup
> **Then** setup checks this before showing any proposal, names what is missing and how to get it, leaves the folder unchanged, installs nothing and does not claim success
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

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

- [ ] Write the run: check, plan, proposal with download size (about 2.6 GB for all three), apply whenever anything was approved, write missing agreements and style profile, download in the background, rebuild, trial, report — `skills/vault-setup/SKILL.md`
- [ ] Cover the repair run: no approval when nothing changes; name rules missing from existing agreements — same file
- [ ] Add Codex metadata — `skills/vault-setup/agents/openai.yaml`

## Edge cases

| Case | Behaviour |
|---|---|
| Owner declines | No further command; nothing created or downloaded |
| Existing agreements are cut off | File unchanged, missing rules named, readiness not blocked |
| Host sandbox blocks a step | Ask for the host's approval; otherwise report not ready |
| Any script exits non-zero | Report the message and stop |

## Definition of Done

- [ ] `npm run validate` and `node --test tests/skeleton.test.mjs` pass
- [ ] one run in Claude Code on a temporary folder reaches ready, and a declined run leaves the folder unchanged
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
