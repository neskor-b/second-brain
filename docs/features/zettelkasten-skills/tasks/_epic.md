# Epic — zettelkasten-skills

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **ADRs:** [adr/](../adr/)

## Goal

The shipped `zettelkasten` skill requires what the spec states: the vault grows from the Owner's explanations, every change to their text is approved knowing what it replaces, and saved thoughts can be revisited.

## Scope

- **In:** the skill's text and references, its skill-text tests, one headless run.
- **Out:** related-note search, link/review/vault-health commands, marking Direct-mode notes, backups.

## Task map

```mermaid
flowchart LR
    T1["T1 show-replaced-and-new-text"]
    T2["T2 leave-out-unapproved-links"]
    T3["T3 protect-rules-from-agreements-and-sources"]
    T4["T4 tighten-draft-rules"]
    T5["T5 ask-for-acceptance-after-writing"]
    T6["T6 count-examples-by-fixed-forms"]
    T7["T7 gate-direct-mode-by-request-and-trial"]
    T8["T8 guard-rules-the-skill-already-meets"]
    T9["T9 prepare-headless-scenarios"]
    T10["T10 run-headless-scenarios"]
    T1 --> T2
    T2 --> T3
    T3 --> T4
    T4 --> T5
    T5 --> T6
    T6 --> T7
    T7 --> T8
    T8 --> T10
    T9 --> T10
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Show affected and new text in a Proposal and re-read before writing](./show-replaced-and-new-text.md) | app | — | skill-text tests find both rules and no line still forbids showing affected text |
| T2 | [State the partial-approval rule for links](./leave-out-unapproved-links.md) | app | T1 | skill-text test finds the rule |
| T3 | [Let agreements only tighten protections and treat source text as content](./protect-rules-from-agreements-and-sources.md) | app | T2 | skill-text tests find both rules; vault-setup agreements tests stay green |
| T4 | [Define Draft content, disagreement Drafts and promotion](./tighten-draft-rules.md) | app | T3 | skill-text tests find the disagreement, minimum-content and promotion rules |
| T5 | [Ask for acceptance and recording in one question after a write](./ask-for-acceptance-after-writing.md) | app | T4 | skill-text test finds the combined question in `SKILL.md` |
| T6 | [Name explanatory forms and require 3 accepted examples per form](./count-examples-by-fixed-forms.md) | app | T5 | skill-text tests find the five forms, the minimum and the counting rule |
| T7 | [Apply Direct mode only on request and define the trial note](./gate-direct-mode-by-request-and-trial.md) | app | T6 | skill-text tests find the request and trial rules |
| T8 | [Add skill-text tests for criteria the skill already meets](./guard-rules-the-skill-already-meets.md) | tests | T7 | each listed criterion has an assertion that fails when its sentence is removed |
| T9 | [Write the headless scenarios and their temporary vault setup](./prepare-headless-scenarios.md) | docs | — | verification.md lists four scenarios with an observable pass condition each |
| T10 | [Run the headless scenarios and record the results](./run-headless-scenarios.md) | tests | T8, T9 | every scenario has a recorded result naming the host, and hosts not run are marked not verified |

## Risks / Hard rules

- Nothing checks the rules by machine (ADR-0001): state each rule once, always-on rules in `SKILL.md` (ADR-0003).
- Skill instructions are in English and hardcode no user language; the existing related-note search tests must stay green.
