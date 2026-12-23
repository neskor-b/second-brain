#!/usr/bin/env bash
# A throwaway vault of invented notes for the manual host runs (semantic-search T9).
# Usage: host-runs.sh <new-folder>                 set up a ready vault with 15 notes
#        host-runs.sh <vault-made-here> grow       add 800 notes, so the next refresh runs long
#        host-runs.sh <vault-made-here> unproven   make search refuse
#        host-runs.sh <vault-made-here> ready      let it search again
set -euo pipefail
repo="$(cd "$(dirname "$0")/../.." && pwd)"
vault="${1:?usage: host-runs.sh <folder> [grow|unproven|ready]}"
fixtures="$repo/tests/fixtures/semantic-search/notes"

mark() {
  node --input-type=module -e '
    const { writeMarker } = await import(process.argv[1]);
    writeMarker(process.argv[2], process.argv[3]);
  ' "$repo/scripts/lib/vault-state.mjs" "$vault" "$1"
}

case "${2:-new}" in
  new)
    if [ -e "$vault" ]; then
      echo "host-runs: $vault exists; give a new folder" >&2
      exit 1
    fi
    mkdir -p "$vault"
    vault="$(cd "$vault" && pwd -P)"
    node "$repo/scripts/vault.mjs" apply "$vault" >/dev/null
    printf '# Правила сховища\n\nЦе тимчасове сховище для перевірки.\n' >"$vault/_system/agreements.md"
    printf -- '---\naccepted_notes: 0\n---\n' >"$vault/_system/style-profile.md"
    cp "$fixtures"/*.md "$vault/notes/"
    node "$repo/scripts/qmd.mjs" trial "$vault"
    echo "ready: $vault"
    ;;
  grow)
    [ -f "$vault/_system/vault.json" ] || { echo "host-runs: no vault in $vault" >&2; exit 1; }
    i=0
    while [ "$i" -lt 800 ]; do
      i=$((i + 1))
      for source in "$fixtures"/*.md; do
        if [ $((i % 15)) -eq 0 ]; then break; fi
        i=$((i + 1))
        { printf '# Копія %s\n\n' "$i"; tail -n +3 "$source"; printf '\nНомер копії %s.\n' "$i"; } >"$vault/notes/copy-$i.md"
      done
    done
    echo "notes now: $(ls "$vault/notes" | wc -l | tr -d ' ')"
    ;;
  unproven) mark unfinished ;;
  ready) mark ready ;;
  *)
    echo "host-runs: unknown step $2" >&2
    exit 2
    ;;
esac
