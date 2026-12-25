# Epic — link-command

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **CLI contract:** [cli.md](../contracts/cli.md) · **ADRs:** [adr/](../adr/) · No data model: the schema does not change.

## Goal

For one note the Owner names, the plugin proposes connections whose nature it can state and an addition to a fitting navigation note, and writes only what the Owner approves. A "no connection found" answer says what was checked (spec §2).

## Scope

- **In:** note facts and fingerprints (`scripts/notes.mjs`), the `related` command in `scripts/qmd.mjs`, the `link` skill, the boundary in `zettelkasten`, tests and timing.
- **Out:** finding unconnected notes, connecting several notes in one run, creating navigation notes, remembering rejected connections (spec §3).

## Task map

```mermaid
flowchart LR
    T1[T1 note reading and name matching]
    T2[T2 links both ways and navigation notes]
    T3[T3 notes facts command]
    T4[T4 fingerprint and changed commands]
    T5[T5 cut thought and split parts]
    T6[T6 result limit after exclusions]
    T7[T7 related command whole note]
    T8[T8 related long note parts]
    T9[T9 link skill find and propose]
    T10[T10 link skill approve and write]
    T11[T11 zettelkasten boundary]
    T12[T12 linked fixture and timing]
    T1 --> T2
    T2 --> T3
    T3 --> T4
    T2 --> T5
    T3 --> T7
    T5 --> T7
    T6 --> T7
    T7 --> T8
    T4 --> T9
    T7 --> T9
    T4 --> T10
    T9 --> T10
    T10 --> T11
    T8 --> T12
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Read vault notes and match a name by path, file name or alias](./note-reading-and-name-matching.md) | domain | — | unit tests pass for note enumeration, headings outside code blocks, title, navigation type and name matching with none, one, many and navigation results |
| T2 | [Find links in both directions and list navigation notes](./links-both-ways-and-navigation-notes.md) | domain | T1 | unit tests find every supported link form in both directions, ambiguous names linked with every match, and each navigation note's listsNote value |
| T3 | [Add the notes.mjs facts command](./notes-facts-command.md) | ports | T2 | CLI tests return the contract's JSON for all four match values and each error code, and the vault snapshot is unchanged |
| T4 | [Add the fingerprint and changed commands](./fingerprint-and-changed-commands.md) | ports | T3 | CLI tests report modified, renamed (letter case included) and missing files, refuse paths outside the vault and leave the vault unchanged |
| T5 | [Cut a note to its title and thought and split a long text](./cut-thought-and-split-parts.md) | domain | T2 | unit tests cut properties and named sections, report an empty thought and split at headings before paragraphs without losing text |
| T6 | [Apply the result limit after exclusions](./result-limit-after-exclusions.md) | domain | — | unit tests show that excluded paths are dropped before the five-result limit and that search results are unchanged without exclusions |
| T7 | [Add qmd.mjs related for a note searched whole](./related-command-whole-note.md) | ports | T3, T5, T6 | stand-in tests show exclusions, shortfall, nothingToSearch without any qmd run, progress lines and no candidates after any failure |
| T8 | [Search a too-long note in parts and name what is skipped](./related-long-note-parts.md) | ports | T7 | stand-in tests show splitting on a too-long answer, merged candidates with the best score, named skipped parts and no result after any other failure |
| T9 | [Write the link skill up to the numbered proposal](./link-skill-find-and-propose.md) | app | T4, T7 | skill-text tests pin each rule of the listed criteria and the Codex metadata file exists |
| T10 | [Add approval, change check and writing to the link skill](./link-skill-approve-and-write.md) | app | T4, T9 | skill-text tests pin approval per item, re-shown rewording, the changed check before the first write and that a link is not a new acceptance |
| T11 | [State the boundary with link in the zettelkasten skill and README](./zettelkasten-boundary.md) | app | T10 | skill-text tests pin the boundary in both descriptions, the link-write exemption from the acceptance question and the shared safety rules in both skills |
| T12 | [Test candidates on a linked fixture vault and time the search](./linked-fixture-and-timing.md) | tests | T8 | the integration test passes with real qmd or skips without it, and verification.md records the timings, the note files compared before and after, and what was not verified |

## Risks / Hard rules

- 0 note files changed without an approved item; scripts never write notes (spec §6, ADR-0001).
- QMD is reached only through `scripts/qmd.mjs`; scripts stay dependency-free.
- No result is presented after a failed search, and word search needs consent (spec §5 AC-09, AC-13).
- Open, default taken: whether a whole-note search reaches different but related notes (spec §8, SAD §11). T12 observes it.
- Open, default taken: each part of a split note carries the title (contract sync report OQ-2, applied in T5).
