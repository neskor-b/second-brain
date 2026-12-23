#!/usr/bin/env bash
# Probe of the QMD output the search checks depend on (semantic-search T1).
# Usage: ./probe.sh <empty-work-dir>
# Throwaway vaults and an isolated HOME (models symlinked from the real cache). Never downloads:
# needs the three models cached.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
work="$(mkdir -p "${1:?work dir required}" && cd "$1" && pwd -P)"
models="$HOME/.cache/qmd/models"
export HOME="$work/home"
unset XDG_CONFIG_HOME XDG_CACHE_HOME QMD_CONFIG_DIR INDEX_PATH QMD_EMBED_MODEL QMD_RERANK_MODEL QMD_GENERATE_MODEL
mkdir -p "$HOME/.cache/qmd"
ln -s "$models" "$HOME/.cache/qmd/models"
export QMD_TRUST_LOCAL_CONFIG=1

vault() {
  mkdir -p "$work/$1/notes" "$work/$1/.qmd" && cd "$work/$1" && export PWD="$work/$1"
  node --input-type=module -e '
    const { SEARCH_SETTINGS } = await import(process.argv[1]);
    (await import("node:fs")).writeFileSync(".qmd/index.yml", SEARCH_SETTINGS);
  ' "$repo/scripts/lib/search-settings.mjs"
}
run() { echo "\$ qmd $*"; qmd "$@" >"$work/out" 2>"$work/err"; local status=$?; echo "exit $status"; echo '-- stdout'; cat "$work/out"; echo '-- stderr'; cat "$work/err"; }
# One line per result: what the evidence checks read. The first result is also printed whole.
search() {
  echo "\$ qmd query --json --explain -n $1 -c vault '$2'"
  qmd query --json --explain -n "$1" -c vault "$2" >"$work/out" 2>"$work/err"; echo "exit $?"
  node -e '
    const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    if (process.argv[2] === "full") console.log(JSON.stringify({ ...r[0], explain: { ...r[0]?.explain, rrf: "…" } }, null, 2));
    for (const x of r) console.log(x.score, x.file, "| fts", x.explain.ftsScores.length, "| vec", x.explain.vectorScores.length, "| rerank", x.explain.rerankScore.toFixed(3));
    console.log(`${r.length} results, ${r.filter((x) => x.explain.vectorScores.length === 0).length} without a vector score`);
  ' "$work/out" "${3:-}"
  echo '-- stderr'; cat "$work/err"
}
index() {
  node --input-type=module -e '
    import { DatabaseSync } from "node:sqlite";
    const db = new DatabaseSync(".qmd/index.sqlite", { readOnly: true });
    console.table(db.prepare(`SELECT d.path, d.active, length(c.doc) AS chars, substr(d.hash,1,8) AS hash,
      COUNT(v.seq) AS vectors, MIN(v.seq) AS first_seq, MAX(v.seq) AS last_seq, MAX(v.total_chunks) AS total_chunks
      FROM documents d LEFT JOIN content c ON c.hash = d.hash LEFT JOIN content_vectors v ON v.hash = d.hash
      WHERE d.path NOT LIKE ? OR d.path = ? GROUP BY d.path ORDER BY d.path`).all("%sleep-%", "notes/sleep-01.md"));
    console.log(db.prepare("SELECT DISTINCT model FROM content_vectors").all());
  '
}

echo '=== A. empty index ==='
vault empty
run update
run embed
run query --json --explain -c vault 'anything at all'

echo '=== B. 30 close notes, one keyword-only note, a Cyrillic name, an empty note, a long note ==='
vault full
i=0
for how in 'replays the day' 'strengthens new traces' 'moves facts to long-term storage' 'prunes weak links' 'keeps skills sharp'; do
  for who in students musicians drivers surgeons children athletes; do
    i=$((i + 1))
    printf '# Sleep and memory in %s\n\nDeep sleep %s in %s, so what they learned during the day is remembered better the next morning.\n' \
      "$who" "$how" "$who" >"notes/sleep-$(printf %02d $i).md"
  done
done
# Every query word, inside a text about something else: a keyword match that is far in meaning.
printf '# Plumbing invoice\n\nThe plumber asked how deep the drain goes. Replacing the trap helps; the invoice lists pipes, valves and sealant. Keep the receipt for sleep lab rent, and the meter memory card.\n' >notes/plumbing.md
printf '# Форма zqxv4471\n\nПодаткову декларацію zqxv4471 здають до квітня в районну інспекцію.\n' >'notes/Форма податкова zqxv4471.md'
: >notes/empty.md
node -e 'require("fs").writeFileSync("notes/long.md", "# Long note about gardening\n\n" + Array.from({length: 400}, (_, i) => `## Bed ${i}\n\nTomatoes in bed ${i} need water at the root, mulch against weeds and a stake before they lean.\n`).join("\n"))'
run update
run embed
index
search 5 'how deep sleep helps memory' full
search 50 'how deep sleep helps memory'
search 5 'чому після сну краще пам’ятається вивчене' full
search 5 'zqxv4471'

echo '=== C. nothing changed ==='
run update
run embed

echo '=== D. embedding model that cannot load ==='
vault broken
printf '# A\n\nA short note.\n' >notes/a.md
sed -i '' "s#^  embed: .*#  embed: $work/broken.gguf#" .qmd/index.yml
printf 'GGUF' >"$work/broken.gguf"
run update
run embed
search 5 'short note'
