---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-11-29"
feature_size: ""
ticket: ""
---

# 0003 — Reach QMD only through a CLI wrapper, with the vault as the only source of truth

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** neskor (owner) + Claude, during the `survey` greenfield foundation session

## Context

Semantic search through QMD is the plugin's core value (`idea-brief.md` §2, §7). QMD offers a CLI
(`query`, `update`, `embed`, …) and an MCP server (`query`, `get`, `multi_get`, `status`,
`metadata`). The retrieval experiment found that QMD silently ignores a non-default embedding
model in a local config during non-interactive runs unless trust is set, and that index and query
must use the same model (`experiments/retrieval-uk/RESULTS.md` Findings 4–5). We also need to
decide what the plugin persists itself.

## Decision drivers

- No silent fallback to the wrong model (`idea-brief.md` §6 risk 5).
- The index must be refreshed after writes; refresh needs `qmd update` + `qmd embed`, which only the CLI provides (`idea-brief.md` §6 risk 3; `roadmap.md` D3).
- MCP config differs between the two hosts (`idea-brief.md` §6 risk 4).
- Owner-maintained, single machine: the fewer moving parts and stores, the better (`idea-brief.md` §6 risk 6).

## Considered options

1. **CLI only, through one wrapper script** (`scripts/qmd.mjs`) that sets `QMD_TRUST_LOCAL_CONFIG=1`, verifies the model, runs queries and refreshes; no plugin datastore — the vault is the source of truth and the index is derived.
2. **QMD MCP server for queries + CLI for refresh** — native tools in the host, but two access paths and two per-host MCP configs.
3. **Skills call `qmd` directly** — no wrapper; each skill repeats the trust/model rules in prose.

## Decision outcome

**Chosen:** Option 1. One code path enforces the trust and model check that the experiment showed
is otherwise lost silently, and the CLI is needed for refresh anyway. Keeping the vault as the only
source of truth means no plugin database and no migrations; a broken or outdated index is rebuilt
with `qmd embed -f`. The owner confirmed it as part of the default bundle.

## Consequences

**Positive**
- Trust, model check and refresh live in one tested place; both hosts behave the same.
- No MCP config to keep in sync across hosts; no datastore to migrate.
- Index loss costs only a re-embed (~45 s on a 69-note vault with Qwen3, per the experiment).

**Negative**
- Every search is a shell call: the host may ask for a Bash permission, and the skill parses JSON output.
- The wrapper depends on QMD's CLI flags and output format (verified on 2.9.0); a QMD upgrade can break it, and the wrapper's integration tests must catch that.

**Neutral**
- Adding the MCP server later for read-only queries is possible without changing the vault or index; the roadmap's step-1 "MCP config" is dropped from the skeleton for now.
- Where the index and its config live (per-vault `.qmd/` or QMD's global store) is decided in vault setup (roadmap step 3), behind the wrapper.

## Links

- Map: [[../architecture-map.md]] §Conventions, §Datastores
- Evidence: [[../../experiments/retrieval-uk/RESULTS.md]]
- Brief: [[../idea-brief.md]] §6 risks 3–5
- Related ADR: [[0001-write-helper-scripts-in-dependency-free-node-esm]], [[0002-skills-first-plugin-with-shared-skills-tree]]
