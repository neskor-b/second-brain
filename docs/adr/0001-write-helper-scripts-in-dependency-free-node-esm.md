---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-11-29"
feature_size: ""
ticket: ""
---

# 0001 — Write helper scripts in dependency-free Node ESM JavaScript

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** neskor (owner) + Claude, during the `survey` greenfield foundation session

## Context

The plugin is mostly Markdown skills, but several capabilities need deterministic code: a wrapper
around the QMD CLI (trust + model check + index refresh), and later wikilink, orphan and
broken-link scanning for vault health (`roadmap.md` steps 3, 4, 7). The language picked for these
scripts sets the runtime the owner must keep installed and the test/lint toolchain for every later feature.

## Decision drivers

- The owner is the sole operator on macOS and maintains every dependency themself (`idea-brief.md` §6 risk 6).
- QMD already requires Node ≥ 22 (`idea-brief.md` §6 evidence ledger), and Node 24 is installed.
- Scripts must parse Markdown/wikilinks and emit JSON that skills consume — awkward and fragile in shell.
- Both hosts (Claude Code, Codex) run the same scripts through a shell (`idea-brief.md` §3).

## Considered options

1. **Node ≥ 22, ESM JavaScript, zero runtime dependencies, no build step** — `node:test` for tests, Biome as the only devDependency.
2. **Bash scripts** — no package.json; JSON and wikilink parsing in shell, tests with bats.
3. **TypeScript on Node** — type safety, at the cost of a build step or relying on Node's type stripping.

## Decision outcome

**Chosen:** Option 1. It adds no runtime beyond what QMD already needs, handles JSON and Markdown
parsing natively, and keeps the install a plain `git clone` with nothing to build. The owner
confirmed it as part of the default foundation bundle.

## Consequences

**Positive**
- One runtime for the plugin and its search engine; `node --test` needs no test framework.
- Nothing to install at plugin-install time — the scripts run straight from the repo.

**Negative**
- No static types; correctness rests on tests and JSDoc where useful.
- Biome adds a devDependency (`package.json`, lockfile) for contributors, though not for users.

**Neutral**
- Moving to TypeScript later is possible file by file (Node can strip types), with no change to how skills call scripts.

## Links

- Map: [[../architecture-map.md]] §Stack, §Conventions
- Brief: [[../idea-brief.md]] §6
- Related ADR: [[0002-skills-first-plugin-with-shared-skills-tree]], [[0003-reach-qmd-only-through-a-cli-wrapper-over-a-vault-as-source-of-truth]]
