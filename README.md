# Second Brain

A personal agent plugin, installed into both Claude Code and Codex, that helps build an
Obsidian Zettelkasten in your own language. Skills guide note creation, linking and review; helper
scripts handle deterministic mechanics; semantic search runs through the QMD CLI.

**Status:** early (v0.1.0). `vault-setup` creates or repairs a vault and `zettelkasten` turns your own
explanations into approved, linked notes; the other workflows arrive per [`docs/roadmap.md`](docs/roadmap.md).

## Requirements

- macOS, Node.js >= 22.13
- [QMD](https://www.npmjs.com/package/@tobilu/qmd) on `PATH` (for search features)

## Obsidian skills

The plugin uses the `obsidian` plugin from
[obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills).

- **Claude Code:** it is a declared dependency. Add its marketplace first:
  `claude plugin marketplace add obsidianmd/obsidian-skills`
- **Codex:** install it by hand: `codex plugin marketplace add obsidianmd/obsidian-skills`, then
  install Obsidian from the plugin directory.

## Develop

```bash
npm install
npm run check   # validate manifests + tests + lint
```

Architecture and conventions: [`docs/architecture-map.md`](docs/architecture-map.md), [`CLAUDE.md`](CLAUDE.md).
