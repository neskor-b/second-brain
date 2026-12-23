---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-23"
feature_size: "M"
---

# 0001 — Enforce the note rules by skill instructions only

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** neskor, design session

## Context

The spec adds rules the shipped skill lacks: showing replaced and new text, counting Accepted notes per form, keeping agreements from loosening protections. They can live in instructions alone or be partly checked by a new script.

## Decision drivers

- Host parity (spec §6): the same outcomes on both hosts.
- Skills own judgement, scripts own deterministic mechanics (`AGENTS.md`).
- The Style profile is free text in the Owner's language.

## Considered options

1. **Instructions only** — change the skill text.
2. **Instructions plus a readiness script** — a script reads the Style profile and reports whether Direct mode conditions hold.

## Decision outcome

**Chosen:** instructions only. A script would need a fixed profile format and still could not check approvals or shown text.

## Consequences

**Positive**
- No new code, no new contract between skill and script.
- One skill tree behaves the same way on both hosts.

**Negative**
- Nothing checks the rules by machine; keeping them depends on the agent.

**Neutral**
- A readiness script can be added later if the counts turn out wrong in use.

## Links

- Spec: [spec.md](../spec.md)
- SAD: [sad.md](../sad.md) §4
