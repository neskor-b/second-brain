---
id: T1
title: "Extract links from one note and skip code"
layer: "domain"
deps: []
blocks: ["T2"]
acs: ["AC-01", "AC-07"]
files_hint: ["scripts/lib/links.mjs", "tests/links.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T1 — Extract links from one note and skip code

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — Resolve a link target against the vault file list · **Wave:** 1.
- **Lane:** shares `scripts/lib/links.mjs` with T2, T3; `tests/links.test.mjs` with T2, T3 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task gives the check its list of real links, so link-like text in code and web addresses never becomes a finding.

## Inlined context

> | What is a link | `[[…]]`, `![[…]]` and internal Markdown links and images, also in frontmatter; `\|` inside a table separates display text. Addresses with a scheme are ignored, except `file:`, which leads outside the vault. Code is skipped: fenced blocks (also inside quotes and callouts), indented blocks outside lists, inline code | `scripts/lib/links.mjs` |
>
> — `sad.md §8, «What is a link» row, verbatim` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1. The Obsidian CLI needs the app to be running and its orphan means "no incoming links", which is not ours. An agent reading every note cannot promise complete and repeatable results. A link target is never looked up on disk, only in the file list, so nothing outside the vault can be read through a link.
>
> — `ADR-0001 §Decision outcome, verbatim` · full text: [0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md](../adr/0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md)

>     ├── links.mjs            new: links, anchors, aliases and code in one note; name matching
>
> — `sad.md §5, internal decomposition, links.mjs line, verbatim` · full text: [sad.md](../sad.md)

> - JavaScript, Node >= 22.13, ES modules (`.mjs`), zero runtime dependencies, no build step (repository ADR-0001), so there is no Markdown or YAML library.
>
> — `sad.md §2 Constraints, verbatim` · full text: [sad.md](../sad.md)

> - Reference-style Markdown links, HTML links and links inside canvas or base files are not read.
>
> — `sad.md §11 accepted debt, verbatim` · full text: [sad.md](../sad.md)

> - Links inside comments are checked like ordinary text.
>
> — `sad.md §11 accepted debt, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy path

> **Given** the Owner's vault holds a note with a link or an embed whose note or file does not exist, or lies outside the vault
> **When** the Owner asks for a health check
> **Then** the report names the note that holds the link and the link as written, and groups repeated links to the same missing name
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — domain invariant, no false alarm

> **Given** the vault holds valid links with display text, links to existing attachments, embeds, names differing only in letter case or in how the same letters are stored, and link-like text inside code
> **When** the Owner asks for a health check
> **Then** none of them is reported as broken, and links inside code connect nothing
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Export a parser from `scripts/lib/links.mjs` that returns, per link, its line, the text as written, the target, the place (`#…`) and whether it is an embed
- [ ] Cover wikilinks, embeds, internal Markdown links and images, frontmatter links and `\|` inside a table
- [ ] Ignore addresses with a scheme, but keep `file:` marked as leading outside the vault
- [ ] Skip fenced blocks (also in quotes and callouts), indented blocks outside lists and inline code
- [ ] Write `tests/links.test.mjs` with one case per rule, including code inside callouts

## Edge cases

| Case | Behaviour |
|---|---|
| Link-like text inside inline or fenced code | Not returned |
| Indented list item holding a link | Returned |
| `[[Note\|shown]]` in a table row | Target `Note`, display text `shown` |
| `https://…` link | Not returned |
| `file:` link | Returned as leading outside |

## Definition of Done

- [ ] `tests/links.test.mjs` passes with a case for every rule of the «What is a link» convention, code cases included.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
