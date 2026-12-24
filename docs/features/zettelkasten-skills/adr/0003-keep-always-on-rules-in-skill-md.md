---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-23"
feature_size: "M"
---

# 0003 — Keep the always-on rules in SKILL.md

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** neskor, design session

## Context

The acceptance question is written only in the style reference, which Guided mode need not read, so it can be missed and the accepted count stays at zero.

## Decision drivers

- AC-12 and AC-07 must hold in every session.
- References are loaded only when the task calls for them.

## Considered options

1. **Rules that always apply go into `SKILL.md`** — references keep the detail.
2. **Require reading all references before any work** — rules stay where they are.

## Decision outcome

**Chosen:** `SKILL.md`. It is already read in every session. Requiring every reference would load all of them for any task and bury the rule in text the task does not need.

## Consequences

**Positive**
- A rule that must hold cannot be skipped by not opening a reference.

**Negative**
- `SKILL.md` grows.

**Neutral**
- Each rule is stated once; a reference links to it instead of repeating it.

## Links

- Spec: [spec.md](../spec.md)
- SAD: [sad.md](../sad.md) §4
