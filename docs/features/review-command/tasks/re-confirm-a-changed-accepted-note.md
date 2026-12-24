---
id: T8
title: "Require re-confirmation when an Accepted note changes its claim or explanation"
layer: "app"
deps: []
blocks: [T7, T9]
acs: ["AC-17"]
files_hint: ["skills/zettelkasten/SKILL.md", "skills/zettelkasten/references/style-calibration.md", "tests/skill-references.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Require re-confirmation when an Accepted note changes its claim or explanation

## Place in the sequence

- **Blocked by:** — · **Blocks:** T7 — Add proposing a correction to a note from a review, T9 — Hand review requests from the base skill to the review skill · **Wave:** 1, it touches no file of T1 and can run beside it.
- **Lane:** shares `skills/zettelkasten/SKILL.md`, `tests/skill-references.test.mjs` with other tasks — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be offered a correction when the note is wrong or incomplete
> **So that** I do not learn a mistake
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task keeps an Accepted note honest after such a correction, or after any other change to it.

## Inlined context

> - An Accepted note is one listed in the Style profile's accepted table. When a change alters its claim or explanation, the Proposal says so and includes removing the row and lowering the counter, in the same approved write as the change. The row returns only after an explicit yes to the new wording, so a missing answer never leaves the note counted.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> - For the trial note, only its record is removed in that case: the counter never included it, and Direct mode closes for the forms it covered until an explicit yes.
>
> — `sad.md §4, inline decisions, verbatim` · full text: [sad.md](../sad.md)

> The shipped After writing text says that without a yes the profile stays as it is, and for the trial
> note that nothing changes. Both sentences are limited to newly written notes and first-time trials;
> changes to already recorded ones follow the AC-17 rule. The checks in
> `tests/skill-references.test.mjs` that pin these sentences change with them.
>
> — `sad.md §5, building block view, verbatim` · full text: [sad.md](../sad.md)

>     ├── SKILL.md                     review leaves the description; handoff; AC-17 rule; After writing narrowed
>
> — `sad.md §5, tree, abridged` · full text: [sad.md](../sad.md)

>             opt a record was removed
>                 Review-->>Owner: asks whether the new wording is accepted
>                 opt explicit yes
>                     Owner->>Review: accepts
>                     Review->>Vault: records it again with the new evidence
>
> — `sad.md §6, critical flow 3, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** | Write safety | 0 files changed without an approved Proposal |
>
> — `spec.md §6, NFR Write safety, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-17 — domain invariant: acceptance covers the current explanation

> **Given** an Accepted note\
> **When** an approved change alters what it claims or how it explains it\
> **Then** the Owner is asked whether they accept the new wording, and without an explicit yes the note no longer counts as an Accepted note; the Proposal for the change says so beforehand
>
> — `spec.md §5, AC-17, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `skills/zettelkasten/SKILL.md`, add the rule for any change that alters an Accepted note's claim or explanation: the proposal says so and lists removing its row and lowering `accepted_notes`; after writing, ask about the new wording; record it again only on an explicit yes.
- [ ] Cover the trial note: only its record is removed, the counter is unchanged, direct mode closes for its forms until an explicit yes.
- [ ] Limit the two "without it" sentences in After writing to newly written notes and first-time trials.
- [ ] In `references/style-calibration.md`, replace "A materially changed reference needs reconfirmation" with a pointer to that rule.
- [ ] In `tests/skill-references.test.mjs`, update the pinned sentences and add checks for the new rule.

## Edge cases

| Case | Behaviour |
|---|---|
| Change does not alter claim or explanation (typo, link) | Record stays |
| No answer after the write | Note stays uncounted |
| Trial note changed | Counter unchanged; direct mode closed for its forms |
| Count falls below 10 | Guided mode, as the profile rules already say |
| Note not in the accepted table | Rule does not apply |

## Definition of Done

- [ ] the new and updated checks in `tests/skill-references.test.mjs` pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
