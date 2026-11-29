#!/usr/bin/env bash
# Retrieval experiment: best rank of any expected note for each query, per QMD search mode.
# Usage: ./run.sh <label> [set-dir]
#   set-dir (default: .) holds queries.tsv and a project-local .qmd index with collection `notes`.
#   queries.tsv `expected` = comma-separated note basenames; a hit = ANY of them at that rank.
# Output: <set-dir>/results/<label>.tsv and a summary line per mode. Pass threshold (fixed
# 2026-11-29, before the first run): a relevant note in top-3 of `qmd query` for >= 80% of queries.
set -euo pipefail
cd "$(dirname "$0")"
label="${1:?label required}"
cd "${2:-.}"
# Without this, QMD silently ignores a non-default model in .qmd/index.yml in non-interactive
# runs and falls back to embeddinggemma — queries would then be embedded with the wrong model.
export QMD_TRUST_LOCAL_CONFIG=1
echo "set: $(pwd | sed 's|.*/||')  embed model: $(grep '^  embed:' .qmd/index.yml | sed 's/.*\///')"
mkdir -p results
out="results/${label}.tsv"
printf 'id\tkind\texpected\tmode\trank\ttop3\n' > "$out"

tail -n +2 queries.tsv | while IFS=$'\t' read -r id kind expected query; do
  for mode in search vsearch query; do
    files=$(qmd "$mode" --json -n 10 -c notes "$query" 2>/dev/null \
      | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let a=[];try{a=JSON.parse(s)}catch{};console.log(a.map(r=>decodeURIComponent(r.file).replace(/^.*\//,"").replace(/\.md$/,"")).join(","))})')
    rank=$(echo "$files" | tr ',' '\n' | grep -nxF -f <(echo "$expected" | tr ',' '\n') | head -1 | cut -d: -f1 || true)
    top3=$(echo "$files" | cut -d, -f1-3)
    printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$id" "$kind" "$expected" "$mode" "${rank:--}" "$top3" >> "$out"
  done
done

echo "== $label =="
for mode in search vsearch query; do
  awk -F'\t' -v m="$mode" 'NR>1 && $4==m {n++; if($5!="-"){if($5<=1)h1++; if($5<=3)h3++; if($5<=5)h5++; mrr+=1/$5}}
    END {printf "%-8s top1 %2d/%d  top3 %2d/%d (%.0f%%)  top5 %2d/%d  MRR %.2f\n", m, h1, n, h3, n, 100*h3/n, h5, n, mrr/n}' "$out"
done
