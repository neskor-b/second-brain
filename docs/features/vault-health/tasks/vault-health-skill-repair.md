---
id: T11
title: "Add the repair flow to the vault-health skill"
layer: "app"
deps: ["T9", "T10"]
blocks: []
acs: ["AC-10", "AC-11", "AC-12", "AC-16"]
files_hint: ["skills/vault-health/", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T11 — Add the repair flow to the vault-health skill

## Place in the sequence

- **Blocked by:** T9 — Add the vault-health skill that runs the check and presents the report, T10 — Add the link-repair exception to the zettelkasten rules · **Blocks:** — · **Wave:** 3.
- **Lane:** shares `skills/vault-health/` with T9; `tests/skill-references.test.mjs` with T9, T10 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to see the exact change before a reported problem is fixed
> **So that** my wording and my reasoning are never altered unseen
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task lets the Owner fix a finding while seeing the exact change first.

## Inlined context

> **Chosen:** Option 1. The write rules stay in one place. The exception reads: a change that only repairs a broken or ambiguous link needs no related-note search. It covers pointing the link at another target and turning it into plain text with the same words. Creating a missing note, or changing any other text, follows every usual rule.
>
> — `ADR-0002 §Decision outcome, verbatim` · full text: [0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md](../adr/0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md)

> | Repair text | Only the link changes. When the target changes, the words the reader sees are kept as display text; an embed keeps its size setting and gets no display text | here |
>
> — `sad.md §8, «Repair text» row, verbatim` · full text: [sad.md](../sad.md)

> 3. **The script states facts, the skill judges.** The report names what is broken and why, the candidates of an ambiguous link and the notes that carry a missing name as an alias. It never guesses a target from a similar name. The skill treats a target as evident only when it can cite a fact for it; otherwise it asks.
>
> — `sad.md §4, choice 3, verbatim` · full text: [sad.md](../sad.md)

> ```
> alt the finding is an orphan note
> Skill->>Rules: load the write rules
> Skill->>Vault: read the note and the possible targets
> alt no single evident target
> Skill-->>Owner: proposal with old text, new text and why
> Skill->>Vault: read the note again
> alt affected text changed
> Skill->>Vault: write the approved repair
> Skill-->>Owner: what changed, confirmed by a new check
> ```
>
> — `sad.md §6, flow 2, abridged` · full text: [sad.md](../sad.md)

> | A wrong diagnosis passes approval because the proposal sounds certain | Medium | No target from name similarity; the proposal names the fact it rests on; visible words are kept; a new check after the write | neskor |
>
> — `sad.md §11, diagnosis risk, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-10 — happy path, repair

> **Given** the Owner has a health report and asks to fix a broken or ambiguous link
> **When** the agent answers
> **Then** it shows a proposal with the affected text, its replacement and why that target is believed to be the intended one, and writes only what the Owner approves; a repair that changes only a link needs no related-note search first
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — error, intended target unclear

> **Given** a broken or ambiguous link has no single evident intended target
> **When** the Owner asks to fix it
> **Then** the agent says so, shows the candidates if any, and asks the Owner instead of choosing
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context, note rules still apply

> **Given** the affected text of a note changed after the proposal was shown
> **When** the Owner approves the repair
> **Then** nothing is written to that note and the agent proposes again, as for any change to a note
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

### AC-16 — domain invariant, an orphan note may stay isolated

> **Given** the health report lists an orphan note
> **When** the Owner asks to fix it
> **Then** the agent says that a note may stay isolated and that finding connections is the link command's job, and proposes no change
>
> — `spec.md §5, AC-16, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add the repair section to `skills/vault-health/SKILL.md`: load `zettelkasten`, read note and targets, cite the fact behind a target or ask
- [ ] State the orphan answer and the new check after a write
- [ ] Do not copy the write rules; point to `zettelkasten`
- [ ] Add tests to `tests/skill-references.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Only a similar name exists | Not evident: ask |
| Affected text changed since the proposal | Write nothing, propose again |
| Owner declines | Nothing changes |
| Orphan note | No proposal; point to the link command |

## Definition of Done

- [ ] Text tests in `tests/skill-references.test.mjs` for proposal, asking, re-read and the orphan answer pass.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
