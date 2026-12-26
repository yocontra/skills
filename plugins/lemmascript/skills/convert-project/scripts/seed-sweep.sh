#!/bin/bash
# Verify every file in LemmaScript-files.txt under several Z3 random seeds.
# Usage: seed-sweep.sh <repo> [seeds=10]
# Set DAFNY_Z3 to the Z3 that CI uses (the release zip's z3/bin/z3-<version>);
# without it, the dafny on PATH picks its own solver. Set LSC to how the repo
# runs lsc (default "npx --no-install lsc"; for example "bunx --bun lsc").
cd "$1" || exit 1
N=${2:-10}
solver=()
[ -n "$DAFNY_Z3" ] && solver=(--solver-path "$DAFNY_Z3")
# lsc writes the .dfy files; run it once so every file is fresh.
${LSC:-npx --no-install lsc} check --backend=dafny >/dev/null 2>&1 || echo "warn: lsc check failed on the default seed"
status=0
while read -r src _; do
  [ -z "$src" ] && continue
  case "$src" in
    *.tsx) base="${src%.tsx}" ;;
    *.mts) base="${src%.mts}" ;;
    *.cts) base="${src%.cts}" ;;
    *.ts)  base="${src%.ts}" ;;
    *)     base="$src" ;;
  esac
  dfy=$(find . -path "*/${base}.dfy" -not -path "*/node_modules/*" | head -1)
  [ -z "$dfy" ] && { echo "missing $src"; status=1; continue; }
  lib=(); grep -q "Std\." "$dfy" && lib=(--standard-libraries)
  bad=""
  for s in $(seq 0 $((N - 1))); do
    if [ ${#lib[@]} -gt 0 ]; then
      out=$(cd "$(dirname "$dfy")" && dafny verify --unicode-char:true "${solver[@]}" "${lib[@]}" --solver-option "smt.random_seed=$s" "$(basename "$dfy")" 2>&1 | tail -1)
    else
      out=$(cd "$(dirname "$dfy")" && dafny verify --unicode-char:true "${solver[@]}" --boogie "-randomSeed:$s" "$(basename "$dfy")" 2>&1 | tail -1)
    fi
    echo "$out" | grep -q " 0 errors" || bad="$bad $s"
  done
  if [ -n "$bad" ]; then echo "FLAKY $src seeds:$bad"; status=1; else echo "ok    $src"; fi
done < LemmaScript-files.txt
exit $status
