# vault-setup probe findings (T1)

Run 2026-12-22 on macOS, `qmd 2.9.0 (aa247d0)`, Node 24.18.0. Commands 1–3 are in
[`probe.sh`](probe.sh) (`./probe.sh <empty-dir>`); it uses an isolated `HOME` with the real model
cache symlinked in. `<work>` stands for that directory.

## 1. The settings file QMD writes

Commands: `qmd init` with `QMD_EMBED_MODEL`, `QMD_RERANK_MODEL`, `QMD_GENERATE_MODEL` set, then
`qmd collection add . --name vault`, then QMD's own `updateConfig()` for `path: .` and `ignore` (the
CLI has no flag for either, and `collection add` stores an absolute path). QMD serialised every byte;
the result is [`index.yml`](index.yml):

```yaml
collections:
  vault:
    path: .
    pattern: "**/*.md"
    ignore:
      - _system/**
      - attachments/**
models:
  embed: hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf
  generate: hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf
  rerank: hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf
```

`cmp` after `update`, `embed` and all three searches: identical. QMD does not rewrite the file.

## 2. Search scope

One file each in `notes/`, `maps/`, `sources/`, `_system/`, `attachments/`, all with the same words.
`qmd update` → `Indexed: 3 new`; `qmd embed` → `Embedded 3 chunks from 3 documents`.
`qmd search`, `qmd vsearch`, `qmd query` (`--json -n 20`) each returned exactly:

```
qmd://vault/maps/m.md
qmd://vault/notes/n.md
qmd://vault/sources/s.md
```

(order differs per mode). Nothing from `_system/` or `attachments/`.

## 3. Which model made a document's vectors

Index file: `<vault>/.qmd/index.sqlite`.

```sql
CREATE TABLE content_vectors (hash TEXT NOT NULL, seq INTEGER, pos INTEGER, model TEXT NOT NULL,
  embed_fingerprint TEXT, total_chunks INTEGER, embedded_at TEXT, PRIMARY KEY (hash, seq));
CREATE TABLE documents (id INTEGER, collection TEXT, path TEXT, title TEXT, hash TEXT,
  created_at TEXT, modified_at TEXT, active INTEGER, FOREIGN KEY (hash) REFERENCES content(hash), UNIQUE(collection, path));
```

```sql
SELECT v.model FROM documents d JOIN content_vectors v ON v.hash = d.hash
WHERE d.collection = 'vault' AND d.path = ? AND d.active = 1;
```

`model` holds the full URI: `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf`.
`path` is relative to the vault, and search still works after the vault folder is moved.

## 4. Models, download, environment

Cache: `$XDG_CACHE_HOME/qmd/models/`, else `~/.cache/qmd/models/`.

| Model | File | Bytes |
|---|---|---:|
| embed | `hf_Qwen_Qwen3-Embedding-0.6B-Q8_0.gguf` | 639150592 |
| rerank | `hf_ggml-org_qwen3-reranker-0.6b-q8_0.gguf` | 639153184 |
| expand | `hf_tobil_qmd-query-expansion-1.7B-q4_k_m.gguf` | 1282438912 |

Total 2560742688 bytes.

**Download without indexing:** `qmd pull --progress`, run inside the vault. From an empty cache
(stopped after 25 s) stdout carried redrawn lines such as
`⏵ hf_Qwen_Q...8_0.gguf 19.62% (125.42MB/639.15MB) 4.52MB/s | 1m left`, separated by `\r` and
cursor codes; stderr only cursor codes. A partial download is `<file>.ipull` in the cache, so a file
under its final name is a finished one. At the observed ~4 MB/s the full download is about 11 min.

**Variables that redirect the config, index or models** (from `dist/collections.js`, `store.js`,
`llm.js`): `QMD_CONFIG_DIR`, `XDG_CONFIG_HOME`, `XDG_CACHE_HOME`, `INDEX_PATH`, `QMD_EMBED_MODEL`,
`QMD_RERANK_MODEL`, `QMD_GENERATE_MODEL`.

**Working folder:** the local config is found by walking up from the real working directory
(`qmd status` from `notes/` uses the vault's index; from `/tmp` with `PWD` set to the vault it uses
the global one). A collection path of `.` given on the command line resolves from `$PWD`. A child
process needs both set to the vault.

**Writes outside the vault:** `qmd collection add` wrote `~/.config/qmd/trusted.json` (it records
the vault path), even with `QMD_TRUST_LOCAL_CONFIG=1`. After deleting it, `update`, `embed`,
`pull` (models cached), `query`, `vsearch` and `status` wrote nothing outside the vault. The plugin
generates `index.yml` itself and must never run `qmd collection add`, so this does not contradict
ADR-0001. Inside the vault QMD also leaves `.qmd/.qmd-embed.lock.sqlite`.

## 5. Codex sandbox — NOT ANSWERED

Not run. Claude Code's auto mode blocked the command that was to check the Codex CLI's sandbox
options and settings, so nothing about what the sandbox blocks, or what approval unblocks it, is
known. The risk in `sad.md` §11 stays open; T12's Codex host run has to cover it.
