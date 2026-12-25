---
status: Draft
feature: link-command
updated_at: "2026-12-24"
---

# API sync report — link-command

Contract: [`cli.md`](./cli.md), for `target_surfaces: [cli]`. `data-model.md` is absent: a legal
skip, because the feature changes no schema (SAD §2: no datastore, no migrations; SAD §5 adds no
entity). There is no existing schema either, so origins point to the spec, SAD, ADRs and shipped
code. No async flows, so no `events.md`.

## A. Field origins

| schema_path | origin | confidence |
|---|---|---|
| facts.stdin (name) | spec AC-10; SAD §8 Input, Names | high |
| facts.stdin (path selects a note) | chosen here, so that two notes with one name can be told apart | medium |
| facts.match, .matches[] | SAD §6 "Refuse before searching"; AC-10, AC-10b | high |
| facts.note.path, .title | SAD §6 flow 1; AC-09b | high |
| facts.note.headings[] | ADR-0001 (the agent names the headings from the facts) | high |
| facts.linked[] | AC-05; SAD §8 Links; ADR-0001 | high |
| facts.navigationNotes[].path | SAD §4 Navigation notes; AC-04 | high |
| facts.navigationNotes[].listsNote | AC-04 ("does not list it") | high |
| facts.unread[] | chosen here: one unreadable note must not block word search (SAD §8 Vault boundary, §11) | medium |
| related.path, .skipHeadings | ADR-0001; SAD §6 "Search for candidates" | high |
| related.nothingToSearch | SAD §8 Empty note; AC-10c | high |
| related.candidates[] | ADR-0002; `search.results[]` of the semantic-search contract | high |
| related.candidates[] merged across parts | chosen here; upstream limits each part only | medium |
| related.searchedParts | AC-08, AC-09; chosen here as a count | medium |
| related.skippedParts[] | AC-09; SAD §4 Long notes | high |
| related.skippedParts[].heading, .excerpt | chosen here as the way to name a part | medium |
| related.shortfall | AC-05; spec §6 Candidates; ADR-0002 | high |
| related.shortfall.fewestEligible, .eligibleNotes | chosen here | medium |
| fingerprint.paths[], files[] | SAD §4 Change detection; SAD §6 "Judge and present" | high |
| fingerprint.files[].id | AC-12 (a renamed and edited note is still found); the note's `id` property | high |
| fingerprint format `sha256:` | chosen here; SAD §12 says a digest of the content | medium |
| changed.files[], changed[] | AC-12; SAD §6 "Approve and write" | high |
| changed[].renamedTo, rename by equal content or equal `id` | SAD §6 (changed, renamed and deleted files); method chosen here | medium |
| changed[].modified | AC-12; chosen here to tell a renamed and edited note from a renamed one | medium |
| progress, exit codes, stderr line | semantic-search contract; `scripts/lib/cli.mjs`, `qmd-process.mjs` | high |
| existing codes (`cli.usage`, `vault.*`, `search.*`, `index.*`, `models.missing`) | shipped `scripts/qmd.mjs` | high |
| new codes (`notes.*`) | naming convention `module.error_name`, proposed here | medium |

## B. Drift checklist

1. **Command ↔ story** ✓ (no data model, so checked against spec §4): every command maps to a story
   and an AC (contract, "Commands"). US-02 is skill judgement and writing; no script writes.
2. **Error code ↔ repo error definition** ✓ with a note: codes are raised inline as `CliError`; the
   repository has no registry. Existing codes match; `notes.*` is this contract's proposal.
3. **Validation ↔ constraint** ✓: five candidates per search (spec §6), 100,000 characters and 15 s
   progress match shipped code; no schema constraint applies.
4. **Contract ↔ sequence** ✓ with gaps (OQ-1): every SAD §6 `alt` branch has an outcome. Flow
   `nothing to search` is step 3; `search cannot run` is exit `1`; `part too long` is step 6;
   `shortfall` is `shortfall`; `changed files` is `changed`.

### Acceptance criteria coverage

| AC | Covered by |
|---|---|
| AC-01 | `related` success; wording is skill |
| AC-01b, AC-02, AC-02b, AC-02c, AC-03, AC-06, AC-07, AC-07b | skill judgement and writing; no command decides them |
| AC-04 | `facts.navigationNotes[]` |
| AC-05 | `facts.linked[]`; `related` step 7; `shortfall` |
| AC-08 | `related` success fields; number judged is the skill's |
| AC-09, AC-09b | `related` input, steps 3 and 6, `skippedParts` |
| AC-10, AC-10b, AC-10d | `facts.match`, `vault.not_vault` |
| AC-10c | `related.nothingToSearch` |
| AC-11, AC-11b | skill only; no command writes a note |
| AC-12 | `fingerprint`, `changed` |
| AC-13 | `related` failures |
| AC-13b, AC-13c | skill table; `facts.linked[]` and `navigationNotes[]` for word search |

## C. Open questions and follow-ups

| # | Question | Default until answered | Owner | Due |
|---|---|---|---|---|
| OQ-1 | No SAD §6 flow shows a `facts` run with unreadable notes, an out-of-date call (`notes.not_found`, `notes.unknown_heading`) or a failed `fingerprint` or `changed`. Add the branches? | As the contract says: report unread notes; repeat from `facts`; stop and write nothing | `sequences` (neskor) | before the contract is finalized |
| OQ-2 | When a long note is split, does each part carry the title? AC-09b searches "the title and the thought"; nothing says how parts carry them. | Each part is searched with the title in front | `design` (neskor) | before the contract is finalized |

- Semantic-search OQ-1 (word search and a linked folder) is answered for this command by SAD §8:
  links are never followed.
- Spec §8 and SAD §11 still hold two questions due before `tasks`: whether a whole-note search
  reaches different notes, and which requests go to `link` (ADR-0003 answers the second).
