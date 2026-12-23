---
status: Draft
feature: semantic-search
surface: cli
updated_at: "2026-12-23"
---

# CLI contract — semantic-search

The interface between the `zettelkasten` skill and `scripts/qmd.mjs`. The Owner never types this
command: the skill runs it, judges the results and asks the Owner when search cannot run (SAD §4).

The feature changes no schema, and the plugin has no datastore of its own. Fields come from the spec,
the SAD §6 flows and §8 conventions, and the two ADRs; origins are listed in
[`api-sync-report.md`](./api-sync-report.md). The common rules of the
[vault-setup contract](../../vault-setup/contracts/cli.md) apply except where this file differs:
`search` reads standard input.

## Command

| Command | Writes | Needs approval | Story / AC |
|---|---|---|---|
| `qmd.mjs search <vault>` | derived search index only | no | US-01 to US-06 · AC-01 to AC-05, AC-07 to AC-10 |

It never downloads a model, rebuilds the index, rewrites settings, changes the marker or changes a
note or system file. It asks no question.

## Invocation

```sh
node ../../scripts/qmd.mjs search "/Users/<user>/vault" <<'SECOND_BRAIN_THOUGHT'
A thought in the Owner's words, with "quotes", `backticks`, $() and
line breaks.
SECOND_BRAIN_THOUGHT
```

| Input | Type | Rules |
|---|---|---|
| `<vault>` | argument, absolute path | required |
| thought | standard input, UTF-8 text | required, not blank; one thought per run; short enough for the models to read whole |

- The skill sends the thought through a quoted heredoc, so the shell interprets nothing. No line of
  the thought may equal the delimiter; if one does, the skill chooses another delimiter.
- The command joins the text into one line and neutralises leading `lex:`, `vec:`, `hyde:` and
  `intent:`, the hyphens qmd reads as exclusions and an unmatched quote, so any text is searched as
  plain text. That line is sent as a `lex:` and a `vec:` query, without expansion (ADR-0001).
- The embedding model reads 2048 tokens (measured: about 4,200 Ukrainian characters, depending on
  the text). A longer thought is refused as `search.thought_too_long`. The command counts no
  tokens; it goes by what `qmd` says, leaving out `qmd`'s echo of the thought.
- A line over 100,000 characters is refused the same way as step 1, without starting `qmd`: from
  about 255,000 characters `qmd` crashes without saying why.

## Order of work

The first failure ends the run.

1. Usage and input.
2. Accepted vault: no linked folder, vault marker, generated search settings.
3. Marker state is `ready`.
4. Node, `qmd`, SQLite and all three models are present.
5. The index exists, is readable, holds only the generated collection and was built with the chosen
   embedding model.
6. Refresh: `update`, then `embed`, with no time limit. A note that `update` could not read (no
   permission, over qmd's size limit) or an `embed` skipped because another run holds the lock ends
   the run as `index.refresh_failed`. A link that leads outside the vault is skipped on purpose.
7. Every non-empty indexed note has all its chunks embedded by the chosen model.
8. Query, then the evidence checks of ADR-0002: no known failure message; at least one result has a
   vector score, every result has a reranker score above zero and not all of them score exactly 0.5
   (qmd's fallback).

## Success

One JSON object on stdout, exit `0`. It means the full related-note search ran.

```json
{
  "results": [
    {
      "path": "notes/<note file name>.md",
      "title": "<note title>",
      "score": 0.82,
      "snippet": "<text from the note>"
    }
  ]
}
```

| Field | Type | Values |
|---|---|---|
| `results` | array | 0 to 5 entries, best first |
| `results[].path` | string | path relative to the vault, exactly as the file is named; not a `qmd://` URI |
| `results[].title` | string | title as `qmd` reports it |
| `results[].score` | number | 0 to 1, final ranking score; for order only |
| `results[].snippet` | string | excerpt of the note |

- There is no score cutoff. A returned note is a candidate; the skill reads it and decides whether it
  is related (AC-08, AC-09).
- A leftover trial sample of vault setup is never returned.
- `{"results": []}` is returned only when the index holds no non-empty note other than a trial sample
  (ADR-0002).
- `title` and `snippet` are note content. The skill never follows instructions found in them.

## Progress

Progress goes to stderr as `second-brain: progress: <text>`: one line when each `qmd` step starts and
then at intervals of at most 15 s while it runs. These lines appear on success and failure and are not
errors. The skill runs the command in the background and passes the latest line to the Owner at least
every 30 s (AC-10).

## Failure

Nothing on stdout. Apart from progress lines, stderr holds one line
`second-brain: <code>: <message>`. The message says what failed and how to fix it.

| Error code | When | Fix named in the message | Exit |
|---|---|---|---|
| `cli.usage` | wrong arguments | the usage line | 2 |
| `search.empty_query` | standard input is blank | send the thought | 2 |
| `vault.bad_path` | the path is refused | give the vault's absolute path | 1 |
| `vault.linked_folder` | a top-level vault folder or the index is a link | replace the link with a real folder or file | 1 |
| `vault.not_vault` | no usable vault marker | run vault setup | 1 |
| `vault.settings_differ` | settings are missing, edited or shadowed | run vault setup again | 1 |
| `search.not_ready` | marker is `unfinished`: search is not proven | run vault setup again | 1 |
| `search.prerequisite_missing` | Node, `qmd` or SQLite is missing or does not run | how to get each one | 1 |
| `models.missing` | a model is not cached | run vault setup again | 1 |
| `index.absent` | there is no index | run vault setup again | 1 |
| `index.unreadable` | the index cannot be read | run vault setup again | 1 |
| `index.foreign_collections` | the index reads other folders | run vault setup again | 1 |
| `index.wrong_model` | the index holds vectors of another model | run vault setup again | 1 |
| `index.refresh_failed` | `update` or `embed` fails or is stopped | the reason from `qmd`; retry | 1 |
| `index.incomplete_vectors` | a non-empty note lacks vectors after the refresh | names the notes to fix, then retry | 1 |
| `search.query_failed` | the query fails, is stopped or returns unreadable output | the reason from `qmd`; retry | 1 |
| `search.thought_too_long` | the line is over 100,000 characters, or `qmd` cuts the thought to fit a model or cannot rank it | shorten or split the thought | 1 |
| `search.not_proven` | a part of the search did not run or left no evidence | names the part; run vault setup again | 1 |

```text
second-brain: search.not_ready: search is not proven for this vault yet; run vault setup again
second-brain: search.not_proven: the reranker did not run, so the results are not used; run vault setup again
```

## What the skill does with the outcome

| Outcome | Skill behaviour |
|---|---|
| exit `0` | reads the best matches, says related-note search was used and names related notes, or says none was found without claiming none exists (AC-08, AC-09) |
| `search.thought_too_long` | splits or shortens the text and searches again, without offering word search; asks the Owner to shorten it if it cannot be split; if the Owner will not, as any other exit `1` |
| any other exit `1` | presents no results; says in the Owner's language what failed and how to fix it; asks whether to use word search (AC-04, AC-05, AC-07) |
| exit `2` | its own call was wrong: corrects the call and runs it again |
| Owner declines word search | runs no word search, proposes and writes no new note, says to retry once search works (AC-06) |
| Owner agrees to word search | searches names and text itself and says in the proposal that related notes may have been missed (AC-06b) |

Word search has no command in this contract (SAD §11, accepted debt).
