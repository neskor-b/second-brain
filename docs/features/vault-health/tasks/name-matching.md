---
id: T2
title: "Resolve a link target against the vault file list"
layer: "domain"
deps: ["T1"]
blocks: ["T3"]
acs: ["AC-01", "AC-03", "AC-07"]
files_hint: ["scripts/lib/links.mjs", "tests/links.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Resolve a link target against the vault file list

## Place in the sequence

- **Blocked by:** T1 — Extract links from one note and skip code · **Blocks:** T3 — Read headings, blocks, aliases and draft status of a note · **Wave:** 2.
- **Lane:** shares `scripts/lib/links.mjs` with T1, T3; `tests/links.test.mjs` with T1, T3 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task decides where each link leads without false alarms over letter case, Unicode form or encoding.

## Inlined context

> | Name matching | Names, paths, extensions, aliases and headings are compared after Unicode NFC and lower-casing. A Markdown link target loses its angle brackets and is percent-decoded first; a malformed sequence stays as written. A target without `/` is a name: first as a note, then as a file with that extension. A target with `/` is a path from the vault root, then from the note's folder, then an ending of a path. Two or more matches are ambiguous. A path that leaves the vault is broken | `scripts/lib/links.mjs` |
>
> — `sad.md §8, «Name matching» row, verbatim` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1. The Obsidian CLI needs the app to be running and its orphan means "no incoming links", which is not ours. An agent reading every note cannot promise complete and repeatable results. A link target is never looked up on disk, only in the file list, so nothing outside the vault can be read through a link.
>
> — `ADR-0001 §Decision outcome, verbatim` · full text: [0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md](../adr/0001-check-the-vault-with-a-script-that-resolves-links-against-its-own-file-list.md)

> - a link leading outside the vault: the outside place is not read and the link is reported as broken
>
> — `spec.md §6.1, abuse cases, verbatim` · full text: [spec.md](../spec.md)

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

### AC-03 — domain invariant, one name must mean one target

> **Given** two files in the vault share a name and a link uses only that name
> **When** the Owner asks for a health check
> **Then** the report lists the link as ambiguous, apart from broken links, and names every candidate
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — domain invariant, no false alarm

> **Given** the vault holds valid links with display text, links to existing attachments, embeds, names differing only in letter case or in how the same letters are stored, and link-like text inside code
> **When** the Owner asks for a health check
> **Then** none of them is reported as broken, and links inside code connect nothing
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add to `scripts/lib/links.mjs` a resolver that takes a target, the linking note's path and the file list, and returns one match, several candidates, nothing, or outside
- [ ] Compare names, paths and extensions after NFC and lower-casing; strip angle brackets and percent-decode Markdown targets
- [ ] Never touch the disk: the file list is the only source
- [ ] Extend `tests/links.test.mjs`; build the NFC and NFD names in the test code, not as committed files

## Edge cases

| Case | Behaviour |
|---|---|
| Two files fit a bare name | All candidates returned |
| Malformed percent sequence | Kept as written |
| Path climbs above the vault root | Outside; nothing is read there |
| Target without `/` and with an extension | Note first, then a file with that extension |

## Definition of Done

- [ ] `tests/links.test.mjs` passes for name, path, ambiguous, outside, case, Unicode-form and encoded-target cases.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
