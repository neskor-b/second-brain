#!/usr/bin/env bash
# Probe of the QMD facts vault setup depends on (vault-setup T1). Usage: ./probe.sh <empty-work-dir>
# Runs with an isolated HOME (models are symlinked from the real cache) so that every write
# outside the throwaway vault is visible. Never downloads: needs the three models cached.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?work dir required}" && cd "$1" && pwd -P)"
qmd_bin="$(command -v qmd)"
qmd_dist="$(node -e 'const p=require("fs").realpathSync(process.argv[1]);console.log(require("path").resolve(p,"../../dist"))' "$qmd_bin")"
models="$HOME/.cache/qmd/models"
export HOME="$work/home"
unset XDG_CONFIG_HOME XDG_CACHE_HOME QMD_CONFIG_DIR INDEX_PATH
mkdir -p "$HOME/.cache/qmd" "$work/vault"
ln -s "$models" "$HOME/.cache/qmd/models"
cd "$work/vault"
export PWD="$work/vault" QMD_TRUST_LOCAL_CONFIG=1
mkdir -p notes maps sources attachments _system

export QMD_EMBED_MODEL="hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf"
export QMD_RERANK_MODEL="hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf"
export QMD_GENERATE_MODEL="hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf"
echo '$ qmd init';                          qmd init
echo '$ qmd collection add . --name vault'; qmd collection add . --name vault
unset QMD_EMBED_MODEL QMD_RERANK_MODEL QMD_GENERATE_MODEL
echo '$ updateConfig(path ".", ignore)'
node --input-type=module -e '
const { setConfigSource, updateConfig } = await import(process.argv[1] + "/collections.js");
setConfigSource({ configPath: process.argv[2] });
updateConfig((c) => { c.collections.vault.path = "."; c.collections.vault.ignore = ["_system/**", "attachments/**"]; });
' "$qmd_dist" "$work/vault/.qmd/index.yml"
cp .qmd/index.yml "$here/index.yml"
echo '$ cat .qmd/index.yml'; cat .qmd/index.yml

printf '# Нотатка\n\nКвантовий крокодил читає газету про фотосинтез.\n' > notes/n.md
printf '# Карта\n\nКвантовий крокодил: карта тем про фотосинтез.\n' > maps/m.md
printf '# Джерело\n\nКвантовий крокодил у книжці про фотосинтез.\n' > sources/s.md
printf '# Agreements\n\nКвантовий крокодил і фотосинтез у правилах.\n' > _system/agreements.md
printf '# Attachment\n\nКвантовий крокодил і фотосинтез у вкладенні.\n' > attachments/a.md
cp .qmd/index.yml "$work/before.yml"
echo '$ qmd update'; qmd update
echo '$ qmd embed';  qmd embed
for mode in search vsearch query; do
  echo "\$ qmd $mode --json -n 20 'крокодил фотосинтез'"
  qmd "$mode" --json -n 20 'крокодил фотосинтез' 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).map(r=>r.file).join("\n")))'
done
echo '$ cmp index.yml before/after indexing and searching'; cmp .qmd/index.yml "$work/before.yml" && echo identical

echo '$ sqlite schema + model per document'
node --input-type=module -e '
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(".qmd/index.sqlite", { readOnly: true });
for (const t of ["content_vectors", "documents"]) console.log(db.prepare("select sql from sqlite_master where name=?").get(t).sql);
console.log(db.prepare("select d.collection, d.path, d.active, v.model, v.seq from documents d join content_vectors v on v.hash=d.hash order by d.path").all());
'
mv "$work/vault" "$work/moved"; cd "$work/moved"; export PWD="$work/moved"
echo '$ (vault moved) qmd search'; qmd search --json 'крокодил' | head -5
echo '$ files in vault';           find . -type f | sort
echo '$ files outside the vault';  cd "$work"; find home -type f -o -type l | sort
echo '$ model cache'; ls -l "$models"
