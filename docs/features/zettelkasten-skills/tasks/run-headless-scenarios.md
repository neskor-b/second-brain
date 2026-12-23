---
id: T10
title: "Run the headless scenarios and record the results"
layer: "tests"
deps: ["T8", "T9"]
blocks: []
acs: ["AC-05", "AC-07", "AC-10", "AC-12"]
files_hint: ["docs/features/zettelkasten-skills/verification.md"]
owner: "neskor"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Run the headless scenarios and record the results

## Place in the sequence

- **Blocked by:** T8 — Add skill-text tests for criteria the skill already meets, T9 — Write the headless scenarios and their temporary vault setup · **Blocks:** nothing · **Wave:** 9.
- **Lane:** shares `verification.md` between T9 and T10.

## Why (user story)

> **As a** Owner
> **I want** to see and approve what will change before it changes
> **So that** my text is not lost or rewritten without my knowledge
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** the agent to write notes in my style once it has enough accepted examples
> **So that** I spend less effort on forms it already knows
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task shows once whether an agent follows the new instructions.

## Inlined context

> The agent does not follow an instruction, since nothing checks it by machine. Mitigation: rules in `SKILL.md`, headless run, final verification; if counts go wrong, add a readiness script; if approvals or shown text fail, rewrite the rule and repeat the scenario
>
> — `sad.md §11, first risk, abridged` · full text: [sad.md](../sad.md)

> earlier headless runs cover only the hosts they were run on.
>
> — `sad.md §10, QG-3, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
>
> — `sad.md §2, Conventions, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read [spec.md](../spec.md), [sad.md](../sad.md) or [adr/](../adr/) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-05 — domain invariant

> **Given** a change would replace or remove text of an existing note
> **When** the agent proposes that change
> **Then** the Proposal shows the existing text that will be replaced or removed together with the text that will replace it, so no wording changes unseen
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the Vault agreements differ from the skill's rules
> **When** the Owner works with the vault
> **Then** the agent says where they differ and follows the agreements, except that they can only tighten, never remove, approval before writes and the three conditions of Direct mode
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-10 — domain invariant

> **Given** there are fewer than 10 Accepted notes, or fewer than 3 accepted examples of the explanatory form asked for
> **When** the Owner asks for Direct mode
> **Then** the agent says what is missing and stays in Guided mode
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — happy path

> **Given** the agent has written a note built on the Owner's explanation
> **When** the write is reported
> **Then** the Owner is asked whether they accept the resulting wording, in a question that also asks to record it in the Style profile; one explicit yes covers both, may name several notes, and makes each count as an Accepted note; a trial note written without the Owner's explanation never counts towards the 10
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [x] Run each scenario on a temporary vault — `docs/features/zettelkasten-skills/verification.md`
- [x] Record host, result and what was not verified; rewrite a failed rule and repeat

## Edge cases

| Case | Behaviour |
|---|---|
| A host is unavailable | Record it as not verified |
| A scenario fails | Record the failure, fix the rule, rerun |

## Definition of Done

- [x] every scenario has a recorded result naming the host, and hosts not run are marked not verified
- [x] every Hard Rule inlined above still holds
- [x] `npm run check` passes
