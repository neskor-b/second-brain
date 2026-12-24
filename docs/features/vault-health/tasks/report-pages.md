---
id: T7
title: "Split a long report into pages"
layer: "ports"
deps: ["T6"]
blocks: ["T8"]
acs: ["AC-01", "AC-09"]
files_hint: ["scripts/health.mjs", "tests/health.test.mjs"]
owner: "neskor"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Split a long report into pages

## Place in the sequence

- **Blocked by:** T6 — Report orphan notes and the healthy verdict · **Blocks:** T8 — Prove the quality targets with fixture vaults and a timed run · **Wave:** 6.
- **Lane:** shares `scripts/health.mjs` with T4, T5, T6; `tests/health.test.mjs` with T4, T5, T6, T8 — serialized.

## Why (user story)

> **As a** Owner
> **I want** to be told when something could not be checked and not to be alarmed by valid writing
> **So that** a clean report really means the vault is healthy
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task makes sure a long report reaches the Owner whole instead of being cut by a host.

## Inlined context

> | Long reports | The report comes in pages of a fixed size limit, chosen at implementation below what both hosts show whole. Every page repeats `counts`, `complete` and `healthy` and names its number and the total. The skill reads all pages, and starts again if `counts` change between them. No report is written to disk | here |
>
> — `sad.md §8, «Long reports» row, verbatim` · full text: [sad.md](../sad.md)

> | A host cuts a page and the Owner sees only part; the page limit is not yet measured on either host | Medium | Pages and `counts` (§8); set the limit at implementation, host runs at the final test | neskor |
>
> — `sad.md §11, page-limit risk, verbatim` · full text: [sad.md](../sad.md)

> All paths in the report are relative to `<vault>` with `/` as the separator, except `vault` itself.
> Every array is always present and may be empty.
>
> — `contracts/cli.md §Report, verbatim` · full text: [cli.md](../contracts/cli.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [cli.md](../contracts/cli.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

> - One page is at most a fixed number of bytes, a constant of the script (OQ-1).
> - Items are filled in the order `unchecked`, `broken`, `ambiguous`, `orphans`, each sorted by path
>   (broken groups by `target`), so an unchanged vault always gives the same pages.
> - A broken group that does not fit continues on the next page with the same `kind`, `target` and
>   `aliasHolders`; the skill joins the parts.
> - Nothing is cut off: every finding is on exactly one page.
> - Each page is a new run over the current files. A `--page` above `pages` is not an error: exit `0`,
>   empty arrays, the current summary.
> - The skill reads pages `1` to `pages`. It discards them and starts again from page 1 when `counts`
>   or `pages` differ between them.
>
> — `contracts/cli.md §Pages, verbatim` · full text: [cli.md](../contracts/cli.md)

> | `--page N` | integer ≥ 1 | page of the report; default `1` |
>
> — `contracts/cli.md §Command, `--page` row, verbatim` · full text: [cli.md](../contracts/cli.md)

## Acceptance criteria

### AC-01 — happy path

> **Given** the Owner's vault holds a note with a link or an embed whose note or file does not exist, or lies outside the vault
> **When** the Owner asks for a health check
> **Then** the report names the note that holds the link and the link as written, and groups repeated links to the same missing name
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — happy path, healthy vault

> **Given** every note was read and nothing is broken, ambiguous or orphaned
> **When** the Owner asks for a health check
> **Then** the report says so and states how many notes were checked
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In `scripts/health.mjs` add `--page N`, `page` and `pages`
- [ ] Choose the page byte limit as one named constant, below the known output limit of both hosts; note in the code that it is not yet measured on a host (OQ-1)
- [ ] Sort and fill in the contract's order; continue a split broken group with the same key fields
- [ ] Extend `tests/health.test.mjs`: join all pages and compare with the full set of findings

## Edge cases

| Case | Behaviour |
|---|---|
| `--page` above `pages` | Exit 0, empty arrays, current summary |
| One broken group larger than a page | Continues on the next page |
| Unchanged vault, two runs | Identical pages |
| Empty report | `pages` is 1 |

## Definition of Done

- [ ] `tests/health.test.mjs` passes proving each finding is on exactly one page and no page exceeds the limit.
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run check` passes
