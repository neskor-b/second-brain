---
id: T3
title: "Generate the search settings and run QMD only inside an accepted vault"
layer: "infra"
deps: ["T1"]
blocks: ["T4", "T6"]
acs: ["AC-03", "AC-10"]
files_hint: ["scripts/lib/search-settings.mjs", "scripts/lib/qmd-process.mjs", "tests/search-settings.test.mjs", "tests/qmd.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T3 — Generate the search settings and run QMD only inside an accepted vault

## Place in the sequence

- **Blocked by:** T1 — Probe the QMD and Codex facts that setup depends on · **Blocks:** T4 — Add the read-only `vault.mjs plan` command, T6 — Add `qmd.mjs check` for prerequisites, models and index · **Wave:** 2, after its blockers.
- **Lane:** shares `scripts/lib/qmd-process.mjs` with T7; `tests/qmd.test.mjs` with T6, T7, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** search to return my thoughts and not the vault's own rules
> **So that** suggestions stay meaningful, especially in a young vault
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task fixes what gets searched and with which models, and stops QMD from running on anything else.

## Inlined context

> | Search settings | One generated `.qmd/index.yml`: collection path `.`, all three models named, `_system/` and `attachments/` ignored; written exactly as QMD itself would write it; any difference is shown in the proposal, and QMD never runs on a file that differs | here |
> | QMD environment | Run inside the vault, only when `.qmd/index.yml` exists there; set `QMD_TRUST_LOCAL_CONFIG=1`; drop variables that redirect the config, index or models | ADR-0001, `scripts/lib/qmd-process.mjs` |
>
> — `sad.md §8, rows «Search settings», «QMD environment», abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** | Trusting the local config would let an edited `.qmd/index.yml` run shell hooks or read outside folders | Medium | Scripts run QMD only on a file identical to the generated one | neskor |
>
> — `sad.md §11, trusted-config risk, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** - QMD is run only by `qmd.mjs`, only inside an accepted vault whose `.qmd/index.yml` is identical to
>   the generated one, with `QMD_TRUST_LOCAL_CONFIG=1` and with variables that redirect the config,
>   index or models removed. The one exception is `qmd --version`, which reads no vault.
>
> — `contracts/cli.md «Common rules», abridged` · full text: [contracts/cli.md](../contracts/cli.md)

> Recommended configuration: Qwen3-Embedding-0.6B + the default reranker and query expansion,
> with `QMD_TRUST_LOCAL_CONFIG=1` (or `qmd trust`) so the model is actually used.
>
> — `experiments/retrieval-uk/RESULTS.md «Verdict», abridged` · full text: [experiments/retrieval-uk/RESULTS.md](../../../../experiments/retrieval-uk/RESULTS.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-03 (US-02) — domain invariant violation

> **Given** the chosen model cannot be proven to be the one in use
> **When** setup finishes its checks
> **Then** setup reports failure, names the invariant "search uses the chosen model" in plain language and does not present the vault as ready
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-10 (US-06) — domain invariant

> **Given** a ready vault
> **When** a search is run over it
> **Then** notes, maps and source records can all appear among the results, and attachments and files from the system area never do
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Generate `.qmd/index.yml` byte for byte as the T1 sample, with an «identical» check and a readable line diff — `scripts/lib/search-settings.mjs`
- [ ] Extend `runQmd` to run inside a given vault, refuse when its settings are absent or differ, and remove the redirecting variables listed in T1 findings; keep `--version` working without a vault — `scripts/lib/qmd-process.mjs`
- [ ] Assert generated output, difference detection and the child environment with the fake `qmd` — `tests/search-settings.test.mjs`, `tests/qmd.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Edited settings file, for example with a shell hook | QMD is not started |
| `.qmd/index.yml` is missing | QMD is not started, so it cannot walk up to another config |
| A redirecting variable is set in the parent process | The child does not receive it |

## Definition of Done

- [ ] `node --test tests/search-settings.test.mjs tests/qmd.test.mjs` passes
- [ ] a test proves QMD is not started on a differing settings file
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
