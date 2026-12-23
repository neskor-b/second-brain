---
status: current
mode: greenfield-bootstrap   # current (brownfield scan) | greenfield-bootstrap (target foundation)
updated_at: "2026-11-29"
reflects_commit: "1a7d586"
# machine-readable keys — encode the DECIDED toolchain (greenfield); "" = not decided / not applicable.
# implement's command-detection cascade reads test_cmd/lint_cmd right after the settings override.
language: "javascript (node >=22.13, ESM, no build step)"
build_cmd: "claude plugin validate ."
test_cmd: "npm test"
lint_cmd: "npm run lint"
migration_tool: ""           # none — the plugin owns no datastore (ADR-0003)
frontend: ""                 # no frontend
---

# Architecture map — second-brain

> The **target foundation** for the Second Brain plugin, fixed by `survey` in greenfield mode and
> read by specify / design / data-model / implement. The repo has no source yet; `scaffold`
> materializes this baseline from `docs/features/_scaffold/tasks.json`, after which this map
> describes what exists. Refresh with `survey` when the repo drifts past `reflects_commit`.
> Intent and scope come from [`idea-brief.md`](idea-brief.md); step order from [`roadmap.md`](roadmap.md).

## Stack

- **What it is:** a personal agent plugin — one repo installed into both **Claude Code** and
  **Codex** — that helps the owner build an Obsidian Zettelkasten in their own language, with semantic
  search through QMD (`idea-brief.md` §7). No server, no UI, no own database.
- **Skills (the product surface):** Markdown Agent Skills — `skills/<name>/SKILL.md` +
  `references/` — one shared tree read by both hosts. Skill instructions are written in English;
  vault content follows the owner's language (no language is hardcoded), per the base skill
  (`skills` repo, `skills/knowledge/obsidian-zettelkasten/SKILL.md`). → [ADR-0002](adr/0002-skills-first-plugin-with-shared-skills-tree.md)
- **Helper scripts:** JavaScript, Node ≥ 22.13, ES modules (`.mjs`), **zero runtime dependencies**,
  no build/transpile step. Node is already required by QMD, so no new runtime is introduced.
  → [ADR-0001](adr/0001-write-helper-scripts-in-dependency-free-node-esm.md)
- **Search engine:** QMD (`@tobilu/qmd`, verified with 2.9.0) via its **CLI only**, behind one
  plugin-owned wrapper; embedding model Qwen3-Embedding-0.6B + QMD's default reranker
  (`experiments/retrieval-uk/RESULTS.md`); search sends typed keyword and meaning lines, without query
  expansion (`experiments/semantic-search/LATENCY.md`). → [ADR-0003](adr/0003-reach-qmd-only-through-a-cli-wrapper-over-a-vault-as-source-of-truth.md)
- **Delegated Obsidian mechanics:** `obsidianmd/obsidian-skills` (`obsidian-markdown`,
  `obsidian-cli`, …) declared as a plugin dependency, not vendored (`roadmap.md` §Out of scope; D2, resolved).
- **Build / test / lint** (`package.json` scripts, created by scaffold):
  - "build" = manifest validation: `claude plugin validate .` (Codex manifest checked by a test until a Codex validator is confirmed);
  - `npm test` → `node --test` (built-in runner, no test framework dependency);
  - `npm run lint` → Biome (`@biomejs/biome`, the only devDependency);
  - `npm run check` → validate + test + lint — the local gate. **No CI yet:** the repo has no remote.

## C4 — system as it is

Target baseline (what `scaffold` builds and the roadmap fills in). The vault and the QMD index live
outside this repo, on the owner's machine.

```mermaid
C4Container
    title Target containers — second-brain plugin
    Person(owner, "Owner", "Single learner building a Zettelkasten in their own language")
    System_Ext(host, "Agent host", "Claude Code or Codex - loads the plugin and runs its skills")
    System_Boundary(plugin, "Second Brain plugin (this repo)") {
        Container(skills, "Skills", "Markdown Agent Skills", "Zettelkasten workflows - guided notes, vault setup, search-before-create, link, review, vault health")
        Container(scripts, "Helper scripts", "Node 22+ ESM, zero deps", "Deterministic mechanics - QMD wrapper, index refresh, wikilink and orphan scan")
        Container(manifests, "Plugin manifests", "JSON", "Claude Code and Codex plugin + marketplace manifests")
    }
    System_Ext(obsskills, "obsidian-skills", "Plugin dependency - obsidian-markdown, obsidian-cli")
    Container_Ext(qmd, "QMD CLI", "Node, local GGUF models", "Hybrid search - BM25 + vectors + rerank")
    ContainerDb(vault, "Obsidian vault", "Markdown files on disk", "Source of truth - notes, maps, _system agreements")
    ContainerDb(index, "QMD index", "SQLite, per vault", "Derived, rebuildable - chunks and embeddings")
    Rel(owner, host, "Converses with")
    Rel(host, manifests, "Installs plugin from")
    Rel(host, skills, "Loads and follows")
    Rel(skills, scripts, "Invokes via shell")
    Rel(skills, obsskills, "Delegates note mechanics to")
    Rel(skills, vault, "Reads and writes approved notes")
    Rel(scripts, qmd, "Runs query, update, embed")
    Rel(scripts, vault, "Scans links read-only")
    Rel(qmd, vault, "Indexes")
    Rel(qmd, index, "Stores vectors in")
```

## Module inventory

Target modules (all `(new)` — created by scaffold or by the roadmap step named).

| Module | Path | Layers | Wired at | Responsibility |
|---|---|---|---|---|
| Claude Code manifests | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | manifest | repo root (marketplace `source: "./"`) | Install the repo as a Claude Code plugin + local marketplace (roadmap step 1) |
| Codex manifests | `.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json` (local source `./`) — D1 resolved by the scaffold prototype; a root `plugin.json` is ignored by Codex | manifest | repo root | Install the same repo as a Codex plugin (roadmap step 1) |
| Skills | `skills/<name>/` (`SKILL.md`, `references/`, `agents/openai.yaml`) | workflow | discovered by both hosts from `skills/` | One folder per skill — `zettelkasten` (step 2), `vault-setup` (3), `link` (5), `review` (6), `vault-health` (7) |
| Helper scripts | `scripts/*.mjs`, shared code in `scripts/lib/` | mechanics | invoked by skills as `node <plugin-root>/scripts/<x>.mjs` | QMD wrapper (`qmd.mjs`) + later link/orphan scanners; JSON on stdout |
| Tests | `tests/*.test.mjs`, fixture vaults in `tests/fixtures/` | test | `npm test` | Unit tests of scripts; integration tests against real `qmd` (skipped when absent); manifest checks |
| Experiments | `experiments/` | evidence | — (not shipped) | Retrieval experiments; `retrieval-uk/run.sh` is the re-runnable benchmark (D4) |
| Docs | `docs/` | docs | — (not shipped) | SDD pipeline artifacts: brief, roadmap, this map, ADRs, features |

## Conventions (cited — the rules a new feature must match)

Greenfield: each rule cites the decision or evidence it comes from; scaffold creates the first
concrete example of each.

- **Module wiring / registration:** a capability is a skill folder under `skills/`; both hosts
  discover it, no per-host registration code. Per-skill Codex metadata in `agents/openai.yaml`, as
  in the base skill (`skills` repo, `skills/knowledge/obsidian-zettelkasten/agents/openai.yaml`). → ADR-0002
- **Skill ↔ script boundary:** skills own judgement (guided mode, proposals, approvals); scripts
  own deterministic mechanics and never write notes or decide (except the vault-setup trial's
  temporary sample in `notes/`, removed at once). A skill references a script by a
  path relative to its own folder (`../../scripts/<x>.mjs`), per the base skill's rule "resolve
  bundled paths relative to this skill" (`…/obsidian-zettelkasten/SKILL.md`, §Resolve context). → ADR-0002
- **QMD access:** only through `scripts/qmd.mjs`; no skill calls `qmd` directly. The wrapper sets
  `QMD_TRUST_LOCAL_CONFIG=1`, fails loudly if the configured embedding model is not the one in
  use, and runs `qmd update` + `qmd embed` (incremental) before every search, not after writes, so hand
  edits are found too
  (`experiments/retrieval-uk/RESULTS.md` Findings 4–5; `experiments/retrieval-uk/run.sh:14`). → ADR-0003
- **Error handling:** scripts print machine output as JSON to stdout, human errors as one line
  `second-brain: <message>` to stderr, and exit non-zero on failure; skills check the exit status
  and report the error instead of continuing. No silent fallback (brief §6 risk 5).
- **IDs:** each note's `id` is a UUID generated once and preserved through revisions and renames
  (`skills` repo, `…/obsidian-zettelkasten/references/notes.md:21`). The plugin generates no other IDs.
- **Persistence / DB access:** none owned. The vault's Markdown files are the source of truth;
  the QMD index is derived and rebuildable (`qmd embed -f`). Scripts never write notes; only
  skills do, after approval. Vault-setup scripts write the marker, areas and search settings after
  approval, and the trial writes then removes a sample in `notes/`. → ADR-0003, vault-setup ADR-0002
- **Migrations:** none (no datastore). A change to the index shape or embedding model is a
  re-embed, not a migration.
- **Tests:** `node:test` + `node:assert/strict`, files `tests/<unit>.test.mjs`; fixture vaults
  under `tests/fixtures/<name>/`; tests that need the real `qmd` binary skip (not fail) when it is
  absent. Skill behaviour can later be checked with `claude plugin eval` (`evals/`) — not in the scaffold.
- **Inter-module communication:** skill → script via shell invocation and JSON stdout; script →
  QMD via child process. No network, no MCP server in v1. → ADR-0003
- **Language:** code, skill instructions, manifests and docs in English (`.claude/sdd.local.md`
  `artifact_language: en`); chat and vault content in the owner's language (roadmap §Decisions so far).
- **UI / styling:** N/A — no frontend.

## Datastores

| Store | Engine | Accessed via | Notes |
|---|---|---|---|
| Obsidian vault | Markdown files on the owner's disk (outside this repo) | skills (write, after approval; mechanics via `obsidian-skills`); scripts (read-only scan) | Source of truth; layout + `_system/` created by vault-setup (step 3) |
| QMD index | SQLite managed by QMD, one per vault | `scripts/qmd.mjs` only | Derived; models in `~/.cache/qmd/models/` (~2.6 GB); config and index in the vault's `.qmd/` (vault-setup ADR-0001) |

## Frontend / UI foundation

<!-- N/A: no frontend -->

## Where things live / closest precedents

- A new workflow command → a new `skills/<name>/` folder, modelled on the base skill's shape
  (`SKILL.md` + `references/` + `agents/openai.yaml`, `skills` repo `skills/knowledge/obsidian-zettelkasten/`).
- New deterministic mechanics (parsing, scanning, QMD calls) → `scripts/<name>.mjs` + `tests/<name>.test.mjs`,
  modelled on `scripts/qmd.mjs` once scaffold creates it.
- A new retrieval benchmark → `experiments/<name>/`, modelled on `experiments/retrieval-uk/` (`run.sh`, `queries.tsv`, `RESULTS.md`).

## Constraints & known tech-debt

- **macOS only, single operator** (brief §3, §5) — no cross-OS paths or Windows support in v1.
- **QMD runtime:** Node ≥ 22.13, Homebrew SQLite on macOS, ~2.6 GB of models — a precondition the
  vault-setup step must check, not install silently (base skill: "do not silently install dependencies").
- **Silent model fallback** (brief §6 risk 5) — every QMD call goes through the wrapper's trust +
  model check; index and query must use the same model.
- **Index freshness** (brief §6 risk 3) — QMD has no watcher, so search refreshes the index itself
  (roadmap D3, resolved).
- **Codex layout** (roadmap D1, resolved) — confirmed against `codex-cli 0.172.0`; Codex has no
  validator yet, so `tests/skeleton.test.mjs` guards the Codex manifests.
- **Cross-marketplace dependency** on `obsidian-skills` (roadmap D2, resolved) — Claude Code allowlists the marketplace; on Codex it is installed by hand.

## Reconciliation with the authored architecture doc

No authored architecture doc (`docs/architecture.md`, `ARCHITECTURE.md`, root `CLAUDE.md`, ADRs)
existed; this map is the reference. Inputs reconciled: `docs/idea-brief.md` (intent, constraints,
risks) and `docs/roadmap.md` (steps, zones). Divergence from the roadmap: step 1 lists "MCP config"
in the skeleton — by ADR-0003 the v1 skeleton ships **no** MCP server config; QMD is reached through the CLI.
