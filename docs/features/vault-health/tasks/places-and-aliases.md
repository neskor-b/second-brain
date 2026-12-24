---
id: T3
title: "Read headings, blocks, aliases and draft status of a note"
layer: "domain"
deps: ["T2"]
blocks: ["T5"]
acs: ["AC-02", "AC-08", "AC-04"]
files_hint: ["scripts/lib/links.mjs", "tests/links.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T3 — Read headings, blocks, aliases and draft status of a note

## Place in the sequence

- **Blocked by:** T2 — Resolve a link target against the vault file list · **Blocks:** T5 — Report broken and ambiguous links · **Wave:** 3.
- **Lane:** shares `scripts/lib/links.mjs` with T1, T2; `tests/links.test.mjs` with T1, T2 — serialized.

## Why (user story)

> **As a** Owner
> **I want** a list of links that no longer lead anywhere
> **So that** I can repair navigation before I forget what each link meant
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task lets the check tell a missing place from a missing note, name alias holders and mark drafts.

## Inlined context

> | Places in a note | A heading matches without formatting and the characters a link cannot hold; a nested `#A#B` must appear in that order; `#^id` matches a block identifier. Places are not checked in a file that was not read | `scripts/lib/links.mjs` |
>
> — `sad.md §8, «Places in a note» row, verbatim` · full text: [sad.md](../sad.md)

> - Aliases are read from the usual frontmatter forms only, without a full YAML parser.
>
> — `sad.md §11 accepted debt, verbatim` · full text: [sad.md](../sad.md)

> - JavaScript, Node >= 22.13, ES modules (`.mjs`), zero runtime dependencies, no build step (repository ADR-0001), so there is no Markdown or YAML library.
>
> — `sad.md §2 Constraints, verbatim` · full text: [sad.md](../sad.md)

> | `orphans[].draft` | boolean | the note's `status` property is `draft` (AC-04) |
>
> — `contracts/cli.md §Findings, `orphans[].draft`, verbatim` · full text: [cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02 — happy path, missing place inside a note

> **Given** a link points to an existing note but to a heading or block that the note does not have
> **When** the Owner asks for a health check
> **Then** the report lists it as broken and says that the note exists but the place in it does not
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — error, alias used as a target

> **Given** a link uses only another note's alias, not its name
> **When** the Owner asks for a health check
> **Then** the report lists the link as broken and names the note that carries that alias
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — happy path

> **Given** a thought note, map or source record links to no other note and no other note links to it
> **When** the Owner asks for a health check
> **Then** the report lists it as an orphan note and says whether it is a draft
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `scripts/lib/links.mjs` return a note's headings, block identifiers, aliases and `status`
- [ ] Add a place check: heading without formatting, nested `#A#B` in order, `#^id` by block identifier
- [ ] Read aliases from the usual frontmatter forms only (no YAML library)
- [ ] Extend `tests/links.test.mjs`

## Edge cases

| Case | Behaviour |
|---|---|
| Heading with formatting or characters a link cannot hold | Still matches |
| `#A#B` where B comes before A | Place missing |
| `#` line inside a code block | Not a heading |
| Note without frontmatter | No aliases, not a draft |

## Definition of Done

- [ ] `tests/links.test.mjs` passes for headings, nested headings, block ids, alias forms and draft status.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
