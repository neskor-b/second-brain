# Note conventions

## Vault layout

```text
notes/          Permanent thoughts and drafts
maps/           Navigation notes and learning routes
sources/        Optional reusable source records
attachments/    Images and other attachments
_system/        Vault marker, agreements, style profile and Difficulties record
```

`vault-setup` creates these, except the Difficulties record, which a review creates with its first
entry. Do not add topic trees (frontend, management and so on): subjects
overlap through links and maps.

Use readable thought titles as file names, without numeric prefixes. Avoid characters the file
system rejects and duplicate base names. Use `aliases` for retrieval and paths in wikilinks where
needed.

## Properties

| Property | Meaning |
| --- | --- |
| `id` | UUID generated once per note (`uuidgen`, lower case). Keep it through revisions and renames. |
| `type` | `permanent` for thoughts, `navigation` for maps, `source` for source records. |
| `status` | `draft` or `permanent`. Every note has it; maps and source records are `permanent` once usable. |

`type: permanent` names the thought-note role even while `status: draft`. Permanent means integrated
and usable, not immutable. Add no difficulty, confidence, mastery or topic properties without a
concrete use. Style evidence belongs in the style profile.

Wikilinks use file names, not IDs, so a rename can break them. Inspect backlinks first, keep aliases
and block IDs, update every affected link and verify. If that cannot be verified, do not rename.

## Thought outline

One note develops one sufficiently complete thought. Its title states a claim, mechanism,
distinction or real question, with the essential conditions. Translate the headings into the user's
language and drop unused sections.

```markdown
---
id: <new UUID>
type: permanent
status: permanent
---

# A title that states the thought

The central idea, including essential conditions.

How or why it works, in language the user understands.

## Example
Code, scenario, diagram or observation, when useful.

## Limits
Assumptions, exceptions, counterexamples or tradeoffs, when material.

## Connections
- [[Existing note]] - how the two relate.

## Sources
URL or title with locator and version, or "own observation" / "own synthesis".
```

Never leave placeholders or invented links in a real note. An original thought needs no external
source. Keep unknown provenance explicit. A citation to an unread page is not verification. Verify
material claims you propose, or keep the uncertainty in a draft.

## Drafts and revision

`status: draft` keeps the user's partial explanation plus a concrete open question or needed test.
The user's question alone is enough; a topic alone is not saved. Mark an error the user agrees is
one as a rejected explanation, never as true. AI editing alone does not make a draft.

When the user still disagrees after discussion, save the draft as
[Mode and approval](../SKILL.md#mode-and-approval) says and add any sources.

Promote after the questions are resolved and the wording agreed, through a proposal. The answer may
come from the user or from you; the user agrees the wording. Keep `id` and path and remove the
resolved question and warnings. Promotion does not prove mastery or make a note a style
reference.

Correct factual mistakes, enrich the same idea in place and separate independently useful thoughts.
When sources conflict, keep both positions, their conditions and the open issue. Do not initialize
Git or commit.

## Navigation notes

A map (`maps/`) gives a framing question, selected real links and explained reading routes. Create
one when a cluster or route emerges. Several maps can point to the same thought, and direct
thought-to-thought links stay. No compulsory home note and no artificial backlinks. Graph edges show
links, not causality, so explain relationships in the text.

## Source records

A `type: source` note in `sources/` holds the title, locator, version or context and the questions
or thoughts it raised. Create one when a source is reused or worth returning to; otherwise cite the
source inside the thought. Do not copy full texts. Keep quotation, paraphrase and the user's own
synthesis distinguishable.
