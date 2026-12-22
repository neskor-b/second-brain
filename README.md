# Second Brain

A personal agent plugin, installed into both Claude Code and Codex, that helps build a
An Obsidian Zettelkasten in your own language. Skills guide note creation, linking and review; helper
scripts handle deterministic mechanics; semantic search runs through the QMD CLI.

**Status:** skeleton (v0.1.0). The only skill is a placeholder; the workflows arrive per
[`docs/roadmap.md`](docs/roadmap.md).

## Requirements

- macOS, Node.js >= 22
- [QMD](https://www.npmjs.com/package/@tobilu/qmd) on `PATH` (for search features)

## Develop

```bash
npm install
npm run check   # validate manifests + tests + lint
```

Architecture and conventions: [`docs/architecture-map.md`](docs/architecture-map.md), [`CLAUDE.md`](CLAUDE.md).
