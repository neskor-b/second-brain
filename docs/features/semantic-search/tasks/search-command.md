---
id: T4
title: "Add `qmd.mjs search <vault>`: preconditions, refresh, query and progress"
layer: "ports"
deps: ["T2"]
blocks: ["T5"]
acs: ["AC-03","AC-04","AC-07","AC-10"]
files_hint: ["scripts/qmd.mjs","scripts/lib/qmd-process.mjs","scripts/lib/vault-state.mjs","tests/qmd-search.test.mjs","tests/helpers/stand-in-qmd.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Add `qmd.mjs search <vault>`: preconditions, refresh, query and progress

## Place in the sequence

- **Blocked by:** T2 — Add query-text preparation and result shaping in scripts/lib/search.mjs · **Blocks:** T5 — Make `search` fail closed unless every part of the search left evidence · **Wave:** 2.
- **Lane:** shares `scripts/qmd.mjs` with T2; shares `scripts/qmd.mjs`, `tests/qmd-search.test.mjs`, `tests/helpers/stand-in-qmd.mjs` with T5 — serialized.

## Why (user story)

> ### US-03: Search the current vault
>
> **As an** Owner
> **I want** my own edits to be searched without any extra step
> **So that** results match what is in the vault now
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> ### US-06: Follow a long refresh
>
> **As an** Owner
> **I want** to see that a long index refresh is still working
> **So that** I do not interrupt it or think the agent is stuck
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

It delivers the one command that always searches the vault as it is now and shows that it is working.

## Inlined context

> **Chosen:** Option 1. The order of checks, refresh and query becomes code that tests can verify, instead of an instruction the agent may skip. Text on stdin, sent through a quoted heredoc, is never interpreted by the shell.
>
> — `ADR-0001 Decision outcome, verbatim` · full text: [0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries.md](../adr/0001-expose-search-as-one-wrapper-command-that-checks-refreshes-and-queries.md)

> | Preconditions | In order: accepted vault (no linked top-level folder, generated settings), marker `ready`, `qmd` and all models present, index present and readable with the chosen model and no other collection. Search never downloads, rebuilds or rewrites; it points to vault setup | here |
> | Refresh | `update` then `embed` without a time limit, before every query | ADR-0001, here |
>
> — `sad.md §8, Preconditions and Refresh, verbatim` · full text: [sad.md](../sad.md)

> ```text
>     Skill->>Wrapper: search for the thought
>     Wrapper->>Vault: check links, marker and search settings
>     Wrapper->>Index: check models and collections
>     alt any check fails
>         Wrapper-->>Skill: what failed and how to fix it
>     else checks pass
>         Wrapper->>QMD: refresh the index, reporting progress
>         QMD->>Vault: read notes
>         QMD->>Index: add, change and deactivate entries
>         Wrapper->>Index: check that every note has its vectors
>         Wrapper->>QMD: query
>         QMD-->>Wrapper: ranked notes with evidence
>         alt refresh, coverage or evidence fails
>             Wrapper-->>Skill: what failed and how to fix it
>         else full search
>             Wrapper-->>Skill: ranked notes
>         end
>     end
> ```
>
> — `sad.md §6 flow 1, search before a proposal, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:**
>
> | Note safety | 0 note files changed by refresh or search | Automated test comparing note files before and after |
>
> — `spec.md §6, Note safety, verbatim` · full text: [spec.md](../spec.md)

> **Hard rule:**
>
> | Writes | Search writes only the derived index; it changes no note or system file | spec §6 |
>
> — `sad.md §8, Writes, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> | Input | Type | Rules |
> |---|---|---|
> | `<vault>` | argument, absolute path | required |
> | thought | standard input, UTF-8 text | required, not blank; one thought per run |
>
> - The skill sends the thought through a quoted heredoc, so the shell interprets nothing. No line of
>   the thought may equal the delimiter; if one does, the skill chooses another delimiter.
> - The command joins the text into one line and neutralises leading `lex:`, `vec:`, `hyde:` and
>   `intent:`, so any text is searched as plain text (ADR-0001).
>
> — `cli.md §Invocation, verbatim` · full text: [cli.md](../contracts/cli.md)

> 1. Usage and input.
> 2. Accepted vault: no linked folder, vault marker, generated search settings.
> 3. Marker state is `ready`.
> 4. Node, `qmd`, SQLite and all three models are present.
> 5. The index exists, is readable, holds only the generated collection and was built with the chosen
>    embedding model.
> 6. Refresh: `update`, then `embed`, with no time limit.
> 7. Every non-empty indexed note has all its chunks embedded by the chosen model.
> 8. Query, then the evidence checks of ADR-0002.
>
> — `cli.md §Order of work, verbatim` · full text: [cli.md](../contracts/cli.md)

> Progress goes to stderr as `second-brain: progress: <text>`: one line when each `qmd` step starts and
> then at intervals of at most 15 s while it runs. These lines appear on success and failure and are not
> errors. The skill runs the command in the background and passes the latest line to the Owner at least
> every 30 s (AC-10).
>
> — `cli.md §Progress, verbatim` · full text: [cli.md](../contracts/cli.md)

> | Error code | When | Fix named in the message | Exit |
> |---|---|---|---|
> | `cli.usage` | wrong arguments | the usage line | 2 |
> | `search.empty_query` | standard input is blank | send the thought | 2 |
> | `vault.bad_path` | the path is refused | give the vault's absolute path | 1 |
> | `vault.linked_folder` | a top-level vault folder or the index is a link | replace the link with a real folder or file | 1 |
> | `vault.not_vault` | no usable vault marker | run vault setup | 1 |
> | `vault.settings_differ` | settings are missing, edited or shadowed | run vault setup again | 1 |
> | `search.not_ready` | marker is `unfinished`: search is not proven | run vault setup again | 1 |
> | `search.prerequisite_missing` | Node, `qmd` or SQLite is missing or does not run | how to get each one | 1 |
> | `models.missing` | a model is not cached | run vault setup again | 1 |
> | `index.absent` | there is no index | run vault setup again | 1 |
> | `index.unreadable` | the index cannot be read | run vault setup again | 1 |
> | `index.foreign_collections` | the index reads other folders | run vault setup again | 1 |
> | `index.wrong_model` | the index holds vectors of another model | run vault setup again | 1 |
> | `index.refresh_failed` | `update` or `embed` fails or is stopped | the reason from `qmd`; retry | 1 |
> | `search.query_failed` | the query fails, is stopped or returns unreadable output | the reason from `qmd`; retry | 1 |
>
> — `cli.md §Failure table, abridged` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-03 — cross-context

> **Given** the Owner added, changed or removed notes in the note application since the last search
> **When** the agent next searches for related notes
> **Then** the results reflect the notes as they are now and name no removed note
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — error

> **Given** related-note search cannot run
> **When** the agent tries to search before a proposal
> **Then** the agent tells the Owner in plain words what failed and how to fix it, and asks whether to use word search instead
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** vault setup has not finished for the vault
> **When** the agent tries to search before a proposal
> **Then** the agent says search is not proven yet, points to running vault setup again and asks whether to use word search
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-10 — happy path

> **Given** many notes changed since the last search
> **When** the refresh runs long
> **Then** the Owner sees progress at least every 30 seconds until results arrive
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Extend `tests/helpers/stand-in-qmd.mjs` so it can fail or be slow in `update`, `embed` and `query`; write `tests/qmd-search.test.mjs` first
- [ ] `scripts/qmd.mjs`: add `search`; read the thought from stdin and prepare it with `lib/search.mjs` (T2)
- [ ] Run the checks in contract order, reusing `assertAcceptedVault`, `readMarker`, `missingPrerequisites`, `modelState`, `indexState`; search never downloads, rebuilds or rewrites
- [ ] Refresh with `update` then `embed --timeout 0` through `runQmdWithProgress`; then `query --json --explain -c vault` with enough results to still give 5 after the trial sample is left out
- [ ] `scripts/lib/qmd-process.mjs`: let `search` report at intervals of at most 15 s (the shipped 30 s stays for setup)
- [ ] `scripts/lib/vault-state.mjs`: make the `vault.linked_folder` message fit search as well as setup

## Edge cases

| Case | Behaviour |
|---|---|
| Blank stdin | `search.empty_query`, exit 2, qmd not run |
| Marker `unfinished` | `search.not_ready`, qmd not run |
| Index absent, unreadable, foreign or wrong model | The matching `index.*` code; the index is not rebuilt |
| `update` or `embed` fails or is stopped | `index.refresh_failed`; `query` is not run |
| `query` fails, is stopped or prints unreadable output | `search.query_failed`, nothing on stdout |
| Index busy because another host is searching | Reported with the refresh or query code; the Owner retries |

## Definition of Done

- [ ] tests/qmd-search.test.mjs shows a JSON result on success, the contract's code and exit status for each precondition, refresh and query failure, progress lines at most 15 s apart, and unchanged note files.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
