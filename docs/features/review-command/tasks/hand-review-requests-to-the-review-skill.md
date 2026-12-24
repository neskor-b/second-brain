---
id: T9
title: "Hand review requests from the base skill to the review skill"
layer: "wiring"
deps: [T3, T5, T8]
blocks: []
acs: ["AC-08"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/workflows.md", "tests/skill-references.test.mjs", "tests/review-skill.test.mjs", "README.md"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T9 — Hand review requests from the base skill to the review skill

## Place in the sequence

- **Blocked by:** T3 — Add the Review question, Draft and hint rules, T5 — Add recording of Learning difficulties, T8 — Require re-confirmation when an Accepted note changes its claim or explanation · **Blocks:** — · **Wave:** after T3 and T5, so no base rule is removed before the review skill holds it, and after T8, which edits the same files.
- **Lane:** shares `skills/zettelkasten/SKILL.md`, `tests/skill-references.test.mjs`, `tests/review-skill.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be asked to recall, predict or apply a thought before it is shown
> **So that** my Attempt shows what I really remember
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task makes the review skill the one source of review behaviour, so ordinary words and the command get the same rules.

## Inlined context

> - The review command is the one source of review behaviour; the base skill's own description of review gives way to it (roadmap step 6, decision D5).
>
> — `spec.md §1, traceability, verbatim` · full text: [spec.md](../spec.md)

>         ├── workflows.md             Learning review section becomes the handoff
>
> — `sad.md §5, tree, abridged` · full text: [sad.md](../sad.md)

> └── skill-references.test.mjs        the two Review checks move out
>
> — `sad.md §5, tree, verbatim` · full text: [sad.md](../sad.md)

> 1. **Own skill, with a handoff line in the base skill** — `skills/review/` owns the review rules and reads the base skill for the common ones; the base skill drops review from its description and points to it.
>
> — `adr/0001, Considered options 1 (chosen), verbatim` · full text: [adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md](../adr/0001-give-review-its-own-skill-that-reuses-the-base-skill-rules.md)

> | The link command edits the same base skill and roadmap | Low | keep base changes small, new tests in their own file; whoever merges second resolves | neskor |
>
> — `sad.md §11, risk 5, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-08 — happy path

> **Given** a vault with permanent notes\
> **When** the Owner asks for a review in any wording, by the command or in ordinary words\
> **Then** the same review rules apply
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/zettelkasten/SKILL.md`, drop review and "quiz me on my notes" from `description` and intro wording about review, and add one handoff line to `../review/SKILL.md`. Keep the pinned phrase about any change to an existing note.
- [ ] In `references/workflows.md`, replace the Learning review section with the handoff.
- [ ] Move the `AC-15 recall first` and `AC-15 difficulties` checks out of `tests/skill-references.test.mjs` into `tests/review-skill.test.mjs`, re-pointed at the review skill; add a check for the handoff and for triggers living only in the review description.
- [ ] In `README.md`, name `review` in the status line.

## Edge cases

| Case | Behaviour |
|---|---|
| "Quiz me" with the base skill already loaded | Handoff line leads to the review rules |
| Review asked in ordinary words | Only the review description carries the triggers |
| Link command edited the base skill first | Keep its changes and resolve the overlap |

## Definition of Done

- [ ] the handoff and description checks in `tests/review-skill.test.mjs` and the remaining `tests/skill-references.test.mjs` checks pass, and no review rule remains in `skills/zettelkasten/`
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
