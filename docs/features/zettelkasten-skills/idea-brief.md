---
status: Draft
owner: "neskor"
updated_at: "2026-12-23"
depth: "medium"
---

# Idea brief — zettelkasten-skills

## 1. Raw idea

> для кроку 2, щоб спершу закрити D2 і D5

## 2. Problem

- **Source-verified:** `skills/second-brain/SKILL.md` is a placeholder that manages no notes.
  Roadmap step 2 replaces it with the Zettelkasten skills, based on `obsidian-zettelkasten`.
- **Source-verified:** two open decisions block the step: D2 (how `obsidian-skills` is obtained)
  and D5 (which parts of the base contract stay, and how it is split into skills).
- **State:** D2 and D5 are decided (§7).

## 3. Users

- **Owner-reported** (project brief `docs/idea-brief.md` §3): one owner, who also installs and
  maintains the plugin, on macOS, driving one vault from Claude Code and Codex.

## 4. Why now

Step 3 (vault setup) shipped on 2026-12-23, so step 2 is the remaining step of wave 2; steps 4, 6
and 7 depend on it (`docs/roadmap.md`). No external deadline established.

## 5. Out of scope

- Vendoring `obsidian-skills` into this repo (`docs/roadmap.md` §Out of scope).
- Semantic search-before-create and index refresh: roadmap step 4.
- Link, review and vault-health commands: roadmap steps 5–7.

Constraint already decided (owner, 2026-12-22, `docs/roadmap.md`): vault agreements keep the guided
default, approval before writes, the 10-note direct-mode gate and the `id` / `type` / `status`
schema.

## 6. Risks

1. **Observed (isolated install, 2026-12-23):** without the `obsidian-skills` marketplace added,
   Second Brain installs but fails to load, `vault-setup` included. Adding it installs the
   dependency.
2. **Unknown:** which parts of the Obsidian skills need a running Obsidian app or the Obsidian CLI.

| Claim / question | Class | Source / origin | Finding / limit |
| --- | --- | --- | --- |
| Cross-marketplace dependency in Claude Code | source-verified | https://code.claude.com/docs/en/plugins/dependencies.md (2026-12-23) | Needs `allowCrossMarketplaceDependenciesOn` in the root marketplace; declared in `plugin.json` without it, the install completes and the plugin fails to load |
| Plugin dependencies in Codex | source-verified | https://developers.openai.com/codex/plugins/build/ (2026-12-23) | The page mentions none; absence on one page is not proof |
| Name of the dependency | source-verified | https://raw.githubusercontent.com/kepano/obsidian-skills/main/.claude-plugin/marketplace.json (2026-12-23) | Plugin `obsidian` in marketplace `obsidian-skills`, version 1.2.4; repo README shows `obsidianmd/obsidian-skills` |

All three pages were read through a summarising fetch tool. No independent critique run.

## 7. Recommendation

**Owner-accepted (D2, 2026-12-23):** Claude Code declares `obsidian@obsidian-skills` as a
dependency and allowlists its marketplace; on Codex the owner installs it by hand from its README.
A skill says so when something it needs is missing. Rejected: manual install on both hosts (an
extra step in Claude Code); an optional dependency (keeps formatting rules in this repo).

**D5 (owner delegated the choice, 2026-12-23: "Можна покращити за потреби та змінити"):** one
`zettelkasten` skill that keeps the base contract; notes are edited as files by default, with the
Obsidian skills for the extras.

**Outcome: ready-for-specify**

The owner asked for the local copy directly, so it was built from this brief without a spec.
Next action: review it, then try it on a real vault.

## 8. Open questions

| Unknown | Consequence | Blocking? | Verification action | Owner |
| --- | --- | --- | --- | --- |
| What do the Obsidian skills need at run time? | A skill may fail without the app or CLI | Nonblocking | Inspect their `SKILL.md` files during design | unassigned |
