---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-11-29"
feature_size: ""
ticket: ""
---

# 0002 — Build a skills-first plugin with one shared skills tree and thin per-host manifests

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** neskor (owner) + Claude, during the `survey` greenfield foundation session

## Context

Second Brain ships to two hosts, Claude Code and Codex, from one repository (`idea-brief.md` §5).
Both read Agent Skills from a `skills/` folder but need their own plugin and marketplace manifests
(`idea-brief.md` §6 risk 4). The roadmap adds one capability per step (setup, search, link,
review, vault health). We need one way to structure capabilities and to divide work between
agent-followed instructions and code.

## Decision drivers

- One source for both hosts; no duplicated skill text (`idea-brief.md` §6 risk 4).
- The base skill's contract — guided mode, an approved proposal before any write — needs judgement, which belongs in instructions, not code (`idea-brief.md` §5).
- Disjoint per-step zones so roadmap waves can run in parallel (`roadmap.md` §Execution path).
- Mechanics that must not drift (QMD trust, model check, refresh) must be deterministic.

## Considered options

1. **Skills-first:** each capability is a folder `skills/<name>/`, shared by both hosts; deterministic mechanics live in `scripts/`; per-host manifests are thin JSON at the repo root.
2. **One monolithic skill** extended with every command as reference sections — matches the base skill today, but every step edits the same folder.
3. **Per-host trees** (`claude/skills/`, `codex/skills/`) generated or copied from a source — handles host divergence, adds a sync step.

## Decision outcome

**Chosen:** Option 1. It keeps one copy of every skill, gives each roadmap step its own folder (the
zones the roadmap waves already assume), and draws a clear line: skills decide and ask for
approval, scripts only compute and report. The owner confirmed it as part of the default bundle.

## Consequences

**Positive**
- A new command is a new folder; both hosts pick it up without registration code.
- Parallel roadmap steps touch disjoint folders.
- Mechanics are unit-tested in one place instead of re-described in prose in several skills.

**Negative**
- Skills reach scripts by relative path (`../../scripts/…`); moving a skill folder means updating those paths.
- Where the hosts differ in skill features, the shared text must use the common subset.

**Neutral**
- The exact Codex manifest location (root `plugin.json` vs `.codex-plugin/plugin.json`) stays open until the step-1 prototype (roadmap D1); it does not affect `skills/`.
- Splitting or merging skills later (roadmap D5) is a folder change, not an architecture change.

## Links

- Map: [[../architecture-map.md]] §Module inventory, §Conventions
- Roadmap: [[../roadmap.md]] steps 1–7, D1, D5
- Related ADR: [[0001-write-helper-scripts-in-dependency-free-node-esm]], [[0003-reach-qmd-only-through-a-cli-wrapper-over-a-vault-as-source-of-truth]]
