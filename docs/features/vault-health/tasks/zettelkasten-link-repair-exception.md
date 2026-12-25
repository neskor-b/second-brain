---
id: T10
title: "Add the link-repair exception to the zettelkasten rules"
layer: "app"
deps: []
blocks: ["T11"]
acs: ["AC-10", "AC-12"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/workflows.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T10 — Add the link-repair exception to the zettelkasten rules

## Place in the sequence

- **Blocked by:** — · **Blocks:** T11 — Add the repair flow to the vault-health skill · **Wave:** 1.
- **Lane:** shares `tests/skill-references.test.mjs` with T9, T11 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to see the exact change before a reported problem is fixed
> **So that** my wording and my reasoning are never altered unseen
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task lets a repair follow the existing write rules without contradicting the search rule.

## Inlined context

> **Chosen:** Option 1. The write rules stay in one place. The exception reads: a change that only repairs a broken or ambiguous link needs no related-note search. It covers pointing the link at another target and turning it into plain text with the same words. Creating a missing note, or changing any other text, follows every usual rule.
>
> — `ADR-0002 §Decision outcome, verbatim` · full text: [0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md](../adr/0002-repair-links-under-the-zettelkasten-write-rules-with-one-search-exception.md)

> | Repair text | Only the link changes. When the target changes, the words the reader sees are kept as display text; an embed keeps its size setting and gets no display text | here |
>
> — `sad.md §8, «Repair text» row, verbatim` · full text: [sad.md](../sad.md)

> Owner decision, 2026-12-24: repairing a link adds no thought, so it is an explicit exception to the rule that related-note search runs before every change to a note. Any other change to a note keeps that rule.
>
> — `spec.md §1, Owner decision, verbatim` · full text: [spec.md](../spec.md)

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

### AC-12 — cross-context, note rules still apply

> **Given** the affected text of a note changed after the proposal was shown
> **When** the Owner approves the repair
> **Then** nothing is written to that note and the agent proposes again, as for any change to a note
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/zettelkasten/SKILL.md`, state the exception once under Related-note search (and keep «Note quality» consistent with it)
- [ ] In `skills/zettelkasten/references/workflows.md`, add link repair under Maintenance; its proposal says no search was needed
- [ ] Add tests to `tests/skill-references.test.mjs`; keep the existing `kept` rules passing

## Edge cases

| Case | Behaviour |
|---|---|
| Repair needs a new note | Every usual rule, search included |
| Any other text changes too | Every usual rule |
| Turning a link into plain text | Covered by the exception, same words |

## Definition of Done

- [ ] New and existing tests in `tests/skill-references.test.mjs` pass, including one for the exception and its limits.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
