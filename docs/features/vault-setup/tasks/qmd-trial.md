---
id: T8
title: "Add `qmd.mjs trial`, the only command that writes `ready`"
layer: "ports"
deps: ["T7"]
blocks: ["T10", "T11"]
acs: ["AC-02", "AC-03", "AC-08"]
files_hint: ["scripts/qmd.mjs", "scripts/lib/model-state.mjs", "tests/qmd.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Add `qmd.mjs trial`, the only command that writes `ready`

## Place in the sequence

- **Blocked by:** T7 — Add `qmd.mjs download` and `rebuild` · **Blocks:** T10 — Write the `vault-setup` skill that runs check, propose, apply, prove, report, T11 — Add real-QMD end-to-end tests for search scope, repair and self-containment · **Wave:** 5, after its blockers.
- **Lane:** shares `scripts/qmd.mjs` with T6, T7; `scripts/lib/model-state.mjs` with T6; `tests/qmd.test.mjs` with T3, T6, T7 — serialized.

## Why (user story)

> **As a** Owner
> **I want** setup to prove which search model is in use
> **So that** related thoughts are not silently missed
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task earns «ready» by proof instead of by configuration.

## Inlined context

> | Vault marker | `_system/vault.json` with plugin name, format number and state (`unfinished` or `ready`); written first; every trial writes `unfinished` before its sample; only a passed trial writes `ready`, and only when the agreements and style profile files exist (their content is not judged, spec §5 AC-13) | here, `scripts/lib/vault-state.mjs` |
> | Trial sample | A uniquely named file in `notes/`, removed from disk and index afterwards; a leftover from an interrupted run is removed by the next one | here |
>
> — `sad.md §8, rows «Vault marker», «Trial sample», abridged` · full text: [sad.md](../sad.md)

> - **Limit (accepted):** the indexing model is read directly; the query model is proven by vector size. Scripts run QMD only on the unchanged generated settings file and without model override variables, so the only fallback is the built-in default, whose vector size differs and fails (ADR-0003).
>
> — `sad.md §10, QG-1 limit, abridged` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1. It checks what was actually stored. For the query side it relies on the vector size: the default model produces 768-number vectors and cannot search an index of 1024-number Qwen3 vectors (the untrusted probe crashed). The full `qmd query` shows that expansion and reranking models load too.
>
> — `adr/0003 «Decision outcome», abridged` · full text: [adr/0003](../adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md)

> | In a large vault the trial sample may not rank among the returned results, reporting a false "not ready" | Low | Unique sample text and a generous result count | neskor |
>
> — `sad.md §11, large-vault risk, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. The index model record is read; indexing is done by QMD.

## API contract

- Order: check marker, agreements, style profile, settings → marker `unfinished` → remove leftover sample, add a unique one in `notes/` → index and embed → read the sample vectors' model → vector search and full `qmd query` → remove sample from disk and index → marker `ready`.
- → `{ "state": "ready", "embeddingModel": "Qwen3-Embedding-0.6B" }`.
- Marker unchanged: `vault.not_vault`, `vault.files_missing`, `vault.settings_differ`, `models.missing`. Marker `unfinished`: `trial.model_not_proven` (message names "search uses the chosen model"), `trial.search_failed`, `trial.sample_not_found`.

— `contracts/cli.md, command `qmd.mjs trial <vault>`, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-02 (US-02) — happy path

> **Given** the vault structure has been created
> **When** setup runs the trial search
> **Then** the Owner is told the vault is ready only if a search using every model that a later search needs finds a temporary sample text and the trial proves that the chosen model served it; a failure of any of those models means not ready, and the sample is removed afterwards
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-03 (US-02) — domain invariant violation

> **Given** the chosen model cannot be proven to be the one in use
> **When** setup finishes its checks
> **Then** setup reports failure, names the invariant "search uses the chosen model" in plain language and does not present the vault as ready
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-08 (US-04) — error

> **Given** setup is interrupted or a model download fails
> **When** the Owner looks at the result
> **Then** the vault carries its marker in an unfinished state, written before anything else, running setup again continues from there, the reason is reported whenever setup could catch the failure, and other actions do not accept the vault until it is ready
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Implement the sequence; name the sample `notes/second-brain-trial-<uuid>.md` with unique text and ask for a generous result count — `scripts/qmd.mjs`
- [ ] Remove the sample on every catchable outcome, and a leftover with that prefix on the next run — `scripts/qmd.mjs`
- [ ] Test each error with a fake `qmd`; add real-`qmd` cases for a good vault and another model's vectors, skipped when `qmd` or models are absent — `tests/qmd.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Agreements file exists but is empty | Trial proceeds; content is not judged |
| A search model fails to load | `trial.search_failed`, not ready |
| Another model made the vectors | `trial.model_not_proven` |
| Previous run was killed | Leftover sample removed; only plugin-prefixed files are removed |

## Definition of Done

- [ ] `node --test tests/qmd.test.mjs` passes for success and all seven error codes
- [ ] a test proves no sample is left and no other note changed
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
