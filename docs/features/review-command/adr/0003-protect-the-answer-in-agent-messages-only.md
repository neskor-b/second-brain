---
status: Accepted
owner: "neskor"
reviewers: []
updated_at: "2026-12-24"
feature_size: "S"
---

# 0003 — Protect the answer in agent messages only

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** neskor, design session

## Context

No title, note text or recorded difficulty that states the thought may be shown before the Attempt
(AC-05). The agent reads files to prepare a question, and a host may show file names or file contents
in its tool activity. A note's title usually states its thought. How each host displays this was not
checked.

## Decision drivers

- Answer protection: 0 Review questions preceded by a statement of the tested thought (spec §6).
- Scripts own deterministic mechanics only, and the feature is size S.

## Considered options

1. **Accept the risk** — the rule covers what the agent says; no new code.
2. **A script that returns a note by id** — titles stay out of commands, although command output can still be opened.

## Decision outcome

**Chosen:** option 1, and spec AC-05, §6 and §7 now say the rule covers the agent's messages. The
script would add code and tests and still not close the exposure. The
final verification shows what each host displays; if the thought is readable there, this decision is
revisited.

## Consequences

**Positive**
- The feature stays instruction text, with no new script.

**Negative**
- The Owner may see a title or a recorded difficulty in the host's tool activity before answering.

**Neutral**
- A note-serving script can be added later without changing vault data.

## Links

- Spec: [spec.md](../spec.md)
- SAD: [sad.md](../sad.md) §11
