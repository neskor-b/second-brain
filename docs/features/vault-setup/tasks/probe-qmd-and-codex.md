---
id: T1
title: "Probe the QMD and Codex facts that setup depends on"
layer: "docs"
deps: []
blocks: ["T3"]
acs: ["AC-02", "AC-10"]
files_hint: ["experiments/vault-setup/"]
owner: "neskor"
estimate: "M"
context_budget: "S"
status: "blocked"
step: "GATE — Codex sandbox probe blocked by auto mode; checklist items 1-4 done"
---

# T1 — Probe the QMD and Codex facts that setup depends on

## Place in the sequence

- **Blocked by:** none · **Blocks:** T3 — Generate the search settings and run QMD only inside an accepted vault · **Wave:** 1, nothing to wait for.
- **Lane:** own lane.

## Why (user story)

> **As a** Owner
> **I want** setup to prove which search model is in use
> **So that** related thoughts are not silently missed
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task turns assumptions about QMD and Codex into recorded facts before code depends on them.

## Inlined context

> | Search settings | One generated `.qmd/index.yml`: collection path `.`, all three models named, `_system/` and `attachments/` ignored; written exactly as QMD itself would write it; any difference is shown in the proposal, and QMD never runs on a file that differs | here |
> | QMD environment | Run inside the vault, only when `.qmd/index.yml` exists there; set `QMD_TRUST_LOCAL_CONFIG=1`; drop variables that redirect the config, index or models | ADR-0001, `scripts/lib/qmd-process.mjs` |
>
> — `sad.md §8, rows «Search settings», «QMD environment», abridged` · full text: [sad.md](../sad.md)

> | The Codex sandbox may block the model download, writes outside the working folder or GPU use | Medium | Try one real Codex run early in implementation; the skill asks for the host's approval and reports a blocked step as not ready | neskor |
>
> — `sad.md §11, Codex sandbox risk, abridged` · full text: [sad.md](../sad.md)

> - Depends on QMD's internal `content_vectors` table; a QMD upgrade can break the check.
>
> — `adr/0003 «Consequences», abridged` · full text: [adr/0003](../adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md)

> 4. **Ops gotcha — the plugin must handle it:** a non-default model in a local `.qmd/index.yml` is
>    **silently ignored** in non-interactive runs (QMD falls back to embeddinggemma) unless
>    `qmd trust` was run or `QMD_TRUST_LOCAL_CONFIG=1` is set. Index and query must use the same
>    model, or "search before create" quietly degrades.
>
> — `experiments/retrieval-uk/RESULTS.md «Findings», 4, abridged` · full text: [experiments/retrieval-uk/RESULTS.md](../../../../experiments/retrieval-uk/RESULTS.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02 (US-02) — happy path

> **Given** the vault structure has been created
> **When** setup runs the trial search
> **Then** the Owner is told the vault is ready only if a search using every model that a later search needs finds a temporary sample text and the trial proves that the chosen model served it; a failure of any of those models means not ready, and the sample is removed afterwards
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-10 (US-06) — domain invariant

> **Given** a ready vault
> **When** a search is run over it
> **Then** notes, maps and source records can all appear among the results, and attachments and files from the system area never do
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Make a throwaway vault in a temporary folder; let QMD 2.9.0 write `.qmd/index.yml` with collection path `.`, all three models and the two ignored folders; save the exact bytes — `experiments/vault-setup/index.yml`
- [ ] Index it and confirm `search`, `vsearch` and `query` never return a file from `_system/` or `attachments/` — `experiments/vault-setup/FINDINGS.md`
- [ ] Record the `content_vectors` schema and how to find which model made one document's vectors — same file
- [ ] Record the model cache file names and sizes, the command that downloads models without indexing, its progress output, and every environment variable that redirects config, index or models — same file
- [ ] Run one Codex session that writes outside the working folder, downloads a small file and loads a model on the GPU; record what the sandbox blocks and what approval unblocks it — same file

## Edge cases

| Case | Behaviour |
|---|---|
| A fact differs from the SAD or the contract | Recorded as a mismatch in FINDINGS.md and raised with the owner before T3 starts |
| QMD writes anything outside the throwaway vault and the model cache | Recorded with the path; it contradicts ADR-0001 |

## Definition of Done

- [ ] `experiments/vault-setup/FINDINGS.md` answers each checklist item with the command run and its output
- [ ] the saved `index.yml` sample is the one QMD 2.9.0 wrote, unedited
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
