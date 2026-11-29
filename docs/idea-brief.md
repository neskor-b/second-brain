---
status: Draft
owner: "neskor"
updated_at: "2026-11-29"
depth: "medium"
---

# Idea brief — second-brain

## 1. Raw idea

> Я хочу створити Second Brain Plugin для управління
> базою знань Obsidian за методологією Zettelkasten.
>
> Плагін має використовувати QMD для пошуку нотаток.
>
> Зараз в репозиторії skills є скіл     obsidian-zettelkasten - я хочу взяти його за основу та розширити до повноціного плагіна.
> Плагін робитимемо в окремій репі - Second Brain.

## 2. Problem

- **Stated pain (owner-reported):** finding related notes is weak. The current
  `obsidian-zettelkasten` skill searches for duplicates and connections only lexically, through
  `obsidian-cli` (skill `SKILL.md`, "Use existing Obsidian skills" table; `references/workflows.md`,
  Guided mode step 4). Thoughts phrased with different words or in another language can be missed,
  so new notes duplicate or fail to link to existing ones.
- **Not selected as pains (owner-reported):** missing ready-made workflow commands (capture,
  inbox processing, review), vault maintenance (orphans, broken links, stale drafts), and
  distribution/installation across agents. Treated as secondary unless the owner raises them again.
- **Evidence status:** the problem is **anticipated, not observed** — the owner has no vault yet
  (owner-reported). There is no incident or measurement showing lexical search failing at a given
  vault size.
- **Desired outcome (proposed, not yet confirmed):** when proposing or linking a note, the agent
  surfaces semantically related existing thoughts reliably enough that duplicates and missed
  connections are rare.

## 3. Users

- **Primary and only user for now:** the owner, as a single learner building a **new** personal
  Zettelkasten vault (owner-reported). Notes will be mostly Ukrainian, with English terms and
  quotations kept as they are (owner decision, 2026-11-29).
- **Agent hosts:** Claude Code and Codex, both driving the same vault (owner-reported constraint).
- **Operator:** the owner also installs and maintains the plugin and its search dependency on
  their own machine (macOS; assumption from the current environment).
- **Later, not now:** public marketplace users with other operating systems and existing vaults
  with other conventions (owner-reported: "спочатку для себе").

## 4. Why now

No trigger established: there is no deadline, course or event driving the timing (owner-reported:
"твердого тригера немає"). The motivation is to start a personal Zettelkasten with good tooling
from the first note. Because nothing is urgent, running the search experiment first costs little.

## 5. Out of scope

Existing/owner-required constraints confirmed so far (owner-reported, 2026-11-29):

- Distribution targets: a **Claude Code plugin** and a **Codex plugin** (not an Obsidian community plugin).
- Note search must use **QMD**.
- Starting point: the `obsidian-zettelkasten` skill in the `skills` repo (`skills/knowledge/obsidian-zettelkasten`).
- The plugin lives in its own repository, `Second Brain` (`~/Desktop/Developer/second brain`), separate from `skills`.

- **v1 scope (owner decision, 2026-11-29):** the full command set — the skill as a plugin, QMD
  wired into "search before create" and link suggestion, new-vault setup, plus capture, inbox,
  review, link and vault-health commands (orphans, broken links). The owner chose this over the
  recommended narrower scope (skill + QMD + vault setup), although the workflow/maintenance pains
  were not selected as current problems (see §2, §7).

Exclusions (owner-reported, 2026-11-29):

- Public marketplace distribution, other operating systems and existing third-party vaults —
  deferred until the plugin proves itself for the owner ("спочатку для себе").
- An Obsidian community (in-app TypeScript) plugin — not the chosen plugin type.

Existing contract to preserve (proposed, from the base skill): guided mode by default, a short
approved proposal before any write, the 10-accepted-note gate for direct mode, and the minimal
`id` / `type` / `status` note schema.

## 6. Risks

1. **Ukrainian semantic retrieval — retired by experiment (2026-11-29).** The concern was that
   QMD's English-optimised default embedding model, and possibly the query-expansion model, would
   miss Ukrainian paraphrases. On the owner's real vault (`software-reading-notes`, 69 notes),
   `qmd query` put a relevant note in the top-3 for 24/24 queries with Qwen3-Embedding-0.6B and
   22/24 with the default model, against an owner-set pass bar of ≥ 80 %
   (`experiments/retrieval-uk/RESULTS.md`). Residual risk: the queries were written by Claude, not
   the owner, and the vault is small and on one topic. Reversible: models can be swapped and
   re-embedded (`qmd embed -f`).
2. **Scope ahead of evidence.** v1 includes capture, inbox, review and vault-health commands, but
   the owner did not select those as current pains and has no vault yet. Some commands may be
   built for workflows that never become habits. Mitigation (proposed): roadmap ordering, so
   commands land after the vault and search are in real use.
3. **Index freshness is the plugin's job.** QMD does not watch files; `qmd update` + `qmd embed`
   must run after note changes, or "search before create" works on a stale index.
4. **Two hosts, partly different formats.** Claude Code and Codex can share `skills/`, but each
   needs its own manifest and marketplace file. The MCP config may differ (`.mcp.json` vs
   portable `mcp.json` with a transport `type`). Serving one repo as both marketplace and plugin
   on Codex is unconfirmed.
5. **Silent model fallback.** QMD ignores a non-default model in a local `.qmd/index.yml` during
   non-interactive runs and quietly falls back to embeddinggemma, unless `qmd trust` was run or
   `QMD_TRUST_LOCAL_CONFIG=1` is set (observed in the experiment). The plugin's setup and refresh
   must make the configured model actually apply, or search silently degrades.
6. **Operational load on the owner.** Node 22+ or Bun, Homebrew SQLite on macOS, about 2 GB of
   default models (more or different with a multilingual model), and a local index — all
   maintained by the owner as sole operator.

Critique: inline self-check only. An independent `devils-advocate` pass was not run, because the
change is personal, reversible and touches no shared access, data or public contract.

Evidence ledger (retrieved 2026-11-29; external pages read through a summarising fetch tool —
confirm exact wording against the raw page before relying on it):

| Claim / question | Class | Source / origin | Finding / limit |
| --- | --- | --- | --- |
| Current skill searches lexically via `obsidian-cli` | source-verified | `skills` repo `aa409cf`, `skills/knowledge/obsidian-zettelkasten/SKILL.md` (Obsidian skills table), `references/workflows.md` (Guided mode, step 4) | No semantic search in the skill |
| Search misses related notes | owner-reported | interview, 2026-11-29 | Anticipated; no vault exists, nothing observed |
| QMD identity and approach (BM25 + vector + LLM rerank, local GGUF via node-llama-cpp, MIT) | source-verified | https://github.com/tobi/qmd README | Author is `tobi`; full-name attribution is inference |
| Default models: embeddinggemma-300M (English-optimised), qwen3-reranker-0.6b, qmd-query-expansion-1.7B | source-verified | QMD README | Ukrainian quality unmeasured |
| Model swap via `QMD_EMBED_MODEL` / `index.yml` `models:`; Qwen3-Embedding suggested for multilingual | source-verified | QMD README | GGUF availability of Qwen3-Embedding for QMD unchecked |
| Surfaces: CLI (`search`, `vsearch`, `query`, `get`, `update`, `embed`, …) and `qmd mcp` (stdio/HTTP; tools `query`, `get`, `multi_get`, `status`, `metadata`) | source-verified | QMD README | MCP argument schemas unchecked |
| Runtime: Node ≥22 or Bun ≥1.0, Homebrew SQLite on macOS, ~2 GB models in `~/.cache/qmd/models/` | source-verified | QMD README | RAM/latency on owner's Mac unknown |
| No file watcher; refresh via `qmd update` + `qmd embed` | source-verified | QMD README | Whether `embed` is incremental unconfirmed |
| Lexical search misses paraphrased Ukrainian/English queries | measured | `experiments/retrieval-uk/RESULTS.md` | BM25 0/39 across both test sets |
| QMD retrieves related Ukrainian notes for paraphrased and English queries | measured | `experiments/retrieval-uk/RESULTS.md`, set B (owner vault, 69 notes, 24 queries) | `query` top-3: Qwen3-Embedding-0.6B 24/24, embeddinggemma 22/24; deterministic over 2 runs; queries written by Claude |
| A non-default model in local `.qmd/index.yml` is ignored without trust | observed | experiment run, QMD 2.9.0 | Fallback to embeddinggemma, without an error |
| Claude Code plugin: `.claude-plugin/plugin.json`, `skills/`, `.mcp.json`; a repo can be marketplace and plugin (`source: "./"`) | source-verified | https://code.claude.com/docs/en/plugins-reference ; https://code.claude.com/docs/en/plugins/marketplace-reference.md | — |
| Codex plugin: portable root `plugin.json`, `skills/`, `mcp.json`; marketplace `.agents/plugins/marketplace.json`; accepts Claude-compatible manifests | source-verified | https://developers.openai.com/codex/plugins/build/ | Repo-root-as-plugin on Codex documented only for Git URL sources; earlier sources showed `.codex-plugin/plugin.json` as primary (format change) |

## 7. Recommendation

**Direction (owner-accepted, 2026-11-29):** build Second Brain as a personal Claude Code + Codex
plugin in its own repository. It is based on `obsidian-zettelkasten`, uses QMD with a multilingual
embedding model for search, and covers new-vault setup plus the full command set (capture, inbox,
review, link, vault health). Prove Ukrainian retrieval first, then split v1 into features with a
roadmap.

**Intended observable result:** when the agent proposes or links a note, it surfaces existing
related thoughts, including ones that are paraphrased or partly in English, so duplicates and
missed connections become rare. Base-skill guarantees stay intact (guided mode, approval before
writes).

**Major tradeoff:** the owner chose the full command set over the recommended narrower v1
(skill + QMD + vault setup). This buys a complete workflow from day one at the cost of building
commands before their need is observed (§6 risk 2).

**Rejected alternatives:**

- Obsidian community plugin — not the owner's target hosts.
- QMD with the default embedding model — it passes the bar (22/24) despite the README's
  "English-optimised" note, but Qwen3-Embedding-0.6B is better on the real vault (24/24, 18 vs 14
  at rank 1). Kept as the fallback if Qwen3 proves impractical.
- An English-language vault — conflicts with the owner's Ukrainian-first convention.
- Going straight to roadmap with the experiment as its first feature — the owner preferred
  evidence first.

**Outcome: proceed** (was needs-evidence; retrieval experiment passed 2026-11-29)

**Evidence — retrieval experiment** (`experiments/retrieval-uk/RESULTS.md`): the owner fixed the
bar before the run (relevant note in the top-3 of `qmd query` for ≥ 80 % of queries). A synthetic
set of 23 notes was misleading (Qwen3 11/15, default 14/15). The owner's real vault passed with
both models, and Qwen3-Embedding-0.6B was best (24/24). Chosen search configuration:
Qwen3-Embedding-0.6B plus QMD's default reranker and query expansion.

**Next action:** `/sdd:roadmap`.

## 8. Open questions

| Unknown | Consequence | Blocking? | Verification action | Owner |
| --- | --- | --- | --- | --- |
| ~~Does QMD with a multilingual embedding model retrieve paraphrased and cross-language related Ukrainian notes well enough?~~ | — | **Resolved 2026-11-29**: yes, 24/24 with Qwen3 on the owner's vault (`experiments/retrieval-uk/RESULTS.md`) | — | neskor |
| ~~Is a Qwen3-Embedding GGUF loadable by QMD, and how does the query-expansion model behave on Cyrillic?~~ | — | **Resolved 2026-11-29**: loads with trust; the hybrid `query` (with expansion + rerank) beats `vsearch` on the vault | — | neskor |
| Does retrieval hold with the owner's own query phrasing and as the vault grows? | Confidence in the chosen model | Nonblocking | Re-run `experiments/retrieval-uk/run.sh` with owner-written queries, then periodically on the growing vault | neskor |
| Can one repo serve both hosts (shared `skills/`, per-host manifests/MCP config; Codex repo-root-as-plugin)? | Repo layout and duplication | Nonblocking | `claude plugin validate` plus a real local Codex install during design | unassigned |
| How is the QMD index kept fresh after note writes (skill-triggered `update`+`embed`, hook, schedule)? | Stale search results | Nonblocking | Decide in spec/design; check whether `qmd embed` is incremental | unassigned |
| Which commands go into the first roadmap slice? | Delivery order and risk 2 | Nonblocking | `/sdd:roadmap` after the experiment passes | neskor |
