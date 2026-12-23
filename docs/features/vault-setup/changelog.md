# Changelog — vault-setup

## vault-setup — create or repair a vault, with search proven before it is called ready

**What:** one setup action, the `vault-setup` skill, turns an empty or new folder into an Obsidian
Zettelkasten vault: `notes/`, `maps/`, `sources/`, `attachments/`, and `_system/` with the vault
agreements and a style profile in the language of the conversation. It reports the vault ready only
after a trial search has shown that Qwen3-Embedding-0.6B is the model in use. Running it again
repairs an incomplete, interrupted or moved vault without changing notes, agreements or the style
profile.

**Why:** set up by hand, search can silently use another model and return weaker results
([spec](spec.md) §1). Key decisions: search settings and index live in the vault's `.qmd/`
([ADR-0001](adr/0001-keep-search-settings-and-index-in-the-vault-qmd-folder.md)); a script plans,
then applies after approval
([ADR-0002](adr/0002-create-and-repair-vaults-with-a-script-that-plans-then-applies.md)); the model
is proven from the index and a trial search
([ADR-0003](adr/0003-prove-the-search-model-from-the-index-and-a-trial-search.md)).

**How to use:** in Claude Code or Codex, ask to set up a vault ("set up my vault") and name a folder.
Review the proposal and approve it. Commands and output shapes: [cli.md](contracts/cli.md).

**Operational notes:**
- Requirements: macOS, Node.js >= 22.13, `qmd` on `PATH` (tried with 2.9.0). Setup names what is
  missing and installs nothing.
- Download: the first run fetches about 2.6 GB of models into the machine's shared cache, after
  approval.
- Migration: none. Feature flag: none.
- Rollback: revert the merge and reinstall the plugin. Vaults already created are plain folders and
  stay as they are.

**Acceptance criteria delivered:** AC-01 … AC-13. The part of AC-08 where other actions refuse an
unfinished vault arrives with roadmap step 4, because no other action exists yet.

**Known limits** ([verification](verification.md), [spec](spec.md) §8):
- The Codex run was reported by the owner, without timings, on skill text older than the final
  progress rules.
- Interactive Claude Code sessions and an installed (not `--plugin-dir`) plugin were not checked.
- With `permissions.blockReadsOutsideWorkingDirectories` set, headless runs needed the repository
  added with `--add-dir`.
- The longest silence during a long rebuild or trial was not measured.
