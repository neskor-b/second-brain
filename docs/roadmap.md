---
status: living
updated_at: "2026-12-24"
---

# Roadmap — second-brain

> **A decomposition, not a promise.** The overall idea broken into incremental steps: what each
> step is, where it comes from, how big it is — or that nobody has looked at it yet — and in which
> order, and parallel lanes, we walk them. **No dates** (except shipped history), **no scores** —
> order is the prioritization. The *solution* for any step lives in its `docs/features/<slug>/`
> spec, not here.

## Destination

The owner runs one Second Brain plugin from both Claude Code and Codex to set up and grow a Ukrainian-first Zettelkasten vault in which every proposed or linked note surfaces semantically related existing thoughts through QMD, with capture, inbox, review, link and vault-health commands on top.

## Steps

| # | Step | Source | Size | Status |
|---|---|---|:---:|---|
| 1 | Plugin skeleton (scaffold) — one repo installable as a Claude Code and a Codex plugin: manifests, `skills/`, MCP config, passes `claude plugin validate` | idea-brief.md §5 Out of scope | S | shipped |
| 2 | Zettelkasten skills in the plugin — `obsidian-zettelkasten` as the starting point, free to be extended, split into several skills, or complemented by new ones where that improves the plugin (e.g. style calibration around `_system/style-profile.md`); `obsidian-skills` declared as a plugin dependency | idea-brief.md §7 Recommendation | M | shipped |
| 3 | New-vault setup — creates the vault layout and `_system/` (vault agreements, style profile), registers the QMD collection with Qwen3-Embedding-0.6B and makes the model actually apply (trust), no silent fallback | idea-brief.md §6 Risks · [spec](features/vault-setup/spec.md) | S | shipped |
| 4 | Semantic search-before-create on a fresh index — the guided workflow's overlap search runs `qmd query` and finds paraphrased / English-mixed related notes; the index is refreshed before every search | idea-brief.md §2 Problem · [spec](features/semantic-search/spec.md) | S | shipped |
| 5 | Link command — suggests meaningful connections for an existing note through QMD | idea-brief.md §5 Out of scope · [spec](features/link-command/spec.md) | S | shipped |
| 6 | Review command — learning review (recall, prediction, application) over existing notes, in its own `review` skill | idea-brief.md §5 Out of scope · [spec](features/review-command/spec.md) | S | shipped |
| 7 | Vault-health command — reports orphans and broken links | idea-brief.md §5 Out of scope · [spec](features/vault-health/spec.md) | S | shipped |
| 8 | Capture & inbox → see [Not yet specified](#not-yet-specified) | idea-brief.md §5 Out of scope | fog | idea |
| 9 | Final verification — manual testing of the finished plugin in Claude Code and Codex on a real vault, including every deferred host run and known limit | owner decision, 2026-12-23 | M | idea |

## Not yet specified

| Area | What we'd have to learn | Blocks | How it gets sharpened |
|---|---|:---:|---|
| Capture & inbox | What gets captured (fleeting thought, link, excerpt), where it lands before processing, and how processing an inbox item fits guided mode's own-explanation + approval contract — neither the brief nor the base skill defines either workflow | 8 | A conversation with the owner after real vault use shows what they actually capture |

## Out of scope

- Public marketplace distribution, other operating systems, existing third-party vaults — deferred until the plugin proves itself for the owner ("спочатку для себе").
- An Obsidian community (in-app TypeScript) plugin — not the chosen plugin type.
- Vendoring `obsidian-skills` into this repo — declared as a plugin dependency instead.

## Open decisions

| # | Question | Type | Owner | Blocks |
|---|---|:---:|:---:|:---:|
| D4 | Does retrieval hold with owner-written queries and as the vault grows? Re-run `experiments/retrieval-uk/run.sh` with the owner's own queries | task | human | — |

## Decisions so far

- D3 resolved: the index is refreshed before every search, not after writes, so hand edits are found too; if semantic search cannot run, the skill says why and searches by words only with the owner's consent → owner, 2026-12-23, [brief](features/semantic-search/idea-brief.md)
- The owner does no manual testing during development: all functionality is built first, then the finished product is tested once (step 9). Until then a step ships on automated checks, isolated installs and agent headless runs; its unrun host checks stay «not verified» and do not block it or the next step → owner, 2026-12-23
- D2 resolved: Claude Code declares `obsidian@obsidian-skills` as a dependency and allowlists its marketplace; on Codex the owner installs it by hand. Without that marketplace added the whole plugin fails to load; adding it installs the dependency (isolated install) → owner, 2026-12-23
- D5 resolved: the base skill is one skill, `skills/zettelkasten/`, with the guided / approval / direct-mode contract kept and style calibration and review as references; step 6 may split review out → owner delegated the choice, 2026-12-23
- The plugin hardcodes no language: it writes and talks in the user's language. Supersedes "Ukrainian-first" in the brief, the Destination above and the architecture map → owner, 2026-12-22, [`vault-setup` spec](features/vault-setup/spec.md)
- D5, vault agreements only: the base skill's guided default, approval before writes, 10-note direct-mode gate and `id`/`type`/`status` schema are written into the agreements as they are; how to split the skills stays open → owner, 2026-12-22
- Distribution: a personal Claude Code + Codex plugin in its own repo, based on `obsidian-zettelkasten` → [`docs/idea-brief.md` §7](idea-brief.md)
- Search: QMD `query` with Qwen3-Embedding-0.6B + default reranker, without query expansion (amended 2026-12-23, [`experiments/semantic-search/LATENCY.md`](../experiments/semantic-search/LATENCY.md)); default model kept as fallback → [`experiments/retrieval-uk/RESULTS.md`](../experiments/retrieval-uk/RESULTS.md)
- The base skill is a starting point, not a frozen contract: it may be extended, decomposed, or complemented by new skills when that improves the plugin → owner instruction in the roadmap session; [`docs/idea-brief.md` §5](idea-brief.md) marks the contract as proposed
- v1 includes the full command set (owner chose it over the narrower scope) → [`docs/idea-brief.md` §5](idea-brief.md)
- `qmd embed` is incremental (only new/changed hashes; `-f` forces a full re-embed) → `@tobilu/qmd` `dist/store.js` `getHashesNeedingEmbedding`
- D1 resolved: Codex installs this repo as both marketplace and plugin from a local path, reading `.codex-plugin/plugin.json` (with `"skills": "./skills/"`) + `.agents/plugins/marketplace.json` (`source: {source: "local", path: "./"}`); a root `plugin.json` is ignored → scaffold S4 prototype, `codex-cli 0.172.0`, isolated `CODEX_HOME`, verified by version probe
- Claude Code plugins may declare `dependencies`; cross-marketplace ones need an allowlist or a prior install → <https://code.claude.com/docs/en/plugins/dependencies.md>

## Dependency graph

```mermaid
flowchart LR
  s1["1 · Plugin skeleton"] -->|skill needs a plugin to live in| s2["2 · Zettelkasten skills"]
  s1 -->|setup command needs a plugin to live in| s3["3 · New-vault setup"]
  s2 -->|replaces the skill's lexical overlap search| s4["4 · Semantic search-before-create"]
  s3 -->|needs the QMD collection + model config| s4
  s4 -->|reuses the QMD retrieval wiring| s5["5 · Link command"]
  s2 -->|uses the skill's review workflow + note schema| s6["6 · Review command"]
  s2 -->|uses the skill's note schema + link rules| s7["7 · Vault-health command"]
  s8["8 · Capture & inbox (fog)"]
  s5 -->|tests the finished product| s9["9 · Final verification"]
  s6 --> s9
  s7 --> s9
  s8 --> s9
```

## Execution path

| Wave | Steps | Zone per step (why parallel-safe) | Unlocks |
|:---:|---|---|---|
| 1 | 1 | 1: repo root — `.claude-plugin/`, `plugin.json`, marketplace + MCP config `(new)` | 2, 3 |
| 2 | 2 ∥ 3 | 2: `skills/zettelkasten/` + any skills split from it `(new)` · 3: `skills/vault-setup/` `(new)` (disjoint skill folders) | 4, 6, 7 |
| 3 | 4 | 4: `skills/zettelkasten/` `(new)` — overlap-search step + pre-search refresh | 5 |
| 4 | 5 ∥ 6 ∥ 7 | 5: `skills/link/` `(new)` · 6: `skills/review/` `(new)` · 7: `skills/vault-health/` `(new)` (disjoint skill folders) | 9 |
| 5 | 9 | the whole plugin; runs alone, after every other step | — |

Steps 6 and 7 could technically run in wave 3. The owner held them back to wave 4 so the commands
land after the vault and semantic search are in real use (idea-brief.md §6 Risks, risk 2). That is an
ordering choice, not a graph edge. Capture & inbox (8) is fog and enters no wave until it is
reconnoitred; step 9 waits for it too.

## Shipped

| Step | Shipped | Link |
|---|---|---|
| 1 · Plugin skeleton | 2026-11-29 | [scaffold tasks](features/_scaffold/tasks.json) |
| 2 · Zettelkasten skills | 2026-12-23 | [changelog](features/zettelkasten-skills/changelog.md) · [PR #3](https://github.com/neskor-b/second-brain/pull/3) |
| 3 · New-vault setup | 2026-12-23 | [changelog](features/vault-setup/changelog.md) |
| 4 · Semantic search-before-create | 2026-12-23 | [changelog](features/semantic-search/changelog.md) |
| 6 · Review command | 2026-12-24 | [changelog](features/review-command/changelog.md) · [PR #4](https://github.com/neskor-b/second-brain/pull/4) |
| 7 · Vault-health command | 2026-12-24 | [changelog](features/vault-health/changelog.md) · [PR #5](https://github.com/neskor-b/second-brain/pull/5) |
| 5 · Link command | 2026-12-25 | [changelog](features/link-command/changelog.md) · [PR #6](https://github.com/neskor-b/second-brain/pull/6) |
