# Second Brain — agent instructions

A personal plugin, installed into both Claude Code and Codex, for building a Ukrainian-first
Obsidian Zettelkasten with semantic search through QMD. Full foundation:
[`docs/architecture-map.md`](docs/architecture-map.md); intent: [`docs/idea-brief.md`](docs/idea-brief.md);
step order: [`docs/roadmap.md`](docs/roadmap.md).

## Layout

| Path | What lives there |
|---|---|
| `skills/<name>/` | One skill per folder: `SKILL.md`, `references/`, `agents/openai.yaml` (Codex metadata). Shared by both hosts. |
| `scripts/*.mjs`, `scripts/lib/` | Helper scripts — Node >= 22 ESM, zero runtime dependencies, no build step. |
| `tests/*.test.mjs`, `tests/fixtures/` | `node:test` suites and fixture vaults. |
| `.claude-plugin/` | Claude Code `plugin.json` + `marketplace.json`. |
| `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` | Codex manifests (a root `plugin.json` is ignored by Codex). Keep versions in sync with `.claude-plugin/plugin.json`. |
| `experiments/` | Retrieval benchmarks — evidence, not shipped. |
| `docs/` | SDD pipeline artifacts (brief, roadmap, map, ADRs, features). |

## Conventions

- **A capability is a skill folder** under `skills/`; both hosts discover it, no per-host
  registration code. → [ADR-0002](docs/adr/0002-skills-first-plugin-with-shared-skills-tree.md)
- **Skill ↔ script boundary:** skills own judgement (guided mode, proposals, approvals); scripts own
  deterministic mechanics and never write notes or decide. A skill calls a script by a path relative
  to its own folder: `node ../../scripts/<x>.mjs`. → ADR-0002
- **Scripts are dependency-free Node ESM** (`.mjs`, Node >= 22, no runtime deps, no transpile).
  → [ADR-0001](docs/adr/0001-write-helper-scripts-in-dependency-free-node-esm.md)
- **QMD only through `scripts/qmd.mjs`.** No skill or other script calls `qmd` directly. The wrapper
  sets `QMD_TRUST_LOCAL_CONFIG=1` on every qmd process (without it QMD silently falls back to its
  default embedding model). → [ADR-0003](docs/adr/0003-reach-qmd-only-through-a-cli-wrapper-over-a-vault-as-source-of-truth.md)
- **Script I/O:** machine output is JSON on stdout; a human error is one line
  `second-brain: <message>` on stderr with a non-zero exit (`scripts/lib/cli.mjs`). Skills check the
  exit status and report the error — no silent fallback.
- **The vault is the source of truth;** the QMD index is derived and rebuildable. Scripts read the
  vault; only skills write notes, and only after the owner approves. The plugin owns no datastore
  and has no migrations.
- **Note IDs:** each note's `id` is a UUID generated once and preserved through revisions and renames.
- **Tests:** `node:test` + `node:assert/strict`, files `tests/<unit>.test.mjs`, fixture vaults in
  `tests/fixtures/<name>/`. Tests that need the real `qmd` binary **skip** (not fail) when it is absent.
- **Language:** code, skill instructions, manifests and docs in English; chat with the owner and
  vault content in Ukrainian.
- **Platform:** macOS, single operator. No cross-OS paths in v1.

## Commands

```bash
npm test          # node --test
npm run lint      # Biome (the only devDependency)
npm run validate  # claude plugin validate .
npm run check     # validate + test + lint — run before every commit
```

There is no CI (the repo has no remote): `npm run check` is the gate.
