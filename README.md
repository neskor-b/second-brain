# Second Brain

A personal agent plugin, installed into both Claude Code and Codex, that helps build an
Obsidian Zettelkasten in your own language. Skills guide note creation, linking and review; helper
scripts handle deterministic mechanics; semantic search runs through the QMD CLI.

**Status:** early (v0.1.0). The first workflow is `vault-setup`, which creates or repairs a vault; the
others arrive per [`docs/roadmap.md`](docs/roadmap.md).

## Requirements

- macOS, Node.js >= 22.13
- [QMD](https://www.npmjs.com/package/@tobilu/qmd) on `PATH` (for search features)

## Develop

```bash
npm install
npm run check   # validate manifests + tests + lint
```

Architecture and conventions: [`docs/architecture-map.md`](docs/architecture-map.md), [`CLAUDE.md`](CLAUDE.md).
