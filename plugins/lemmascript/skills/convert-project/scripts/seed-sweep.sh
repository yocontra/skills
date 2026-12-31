#!/bin/bash
# Verify every file in LemmaScript-files.txt under several Z3 random seeds.
# Usage: seed-sweep.sh <repo> [seeds=10]
# Prefers Bayleaf (BAYLEAF_PATH, ./node_modules/.bin/bayleaf or dafny, `bayleaf` on PATH, or `dafny` symlinked to Bayleaf).
# Legacy .NET Dafny fallback uses --solver-option smt.random_seed=<n> with Std.
# Set DAFNY_Z3 only when running legacy .NET Dafny against a specific external Z3.
# Set LSC to how the repo runs lsc (default "npx --no-install lsc"; e.g. "bun --bun lsc").
[ -n "$1" ] || { echo "usage: seed-sweep.sh <repo> [seeds=10]" >&2; exit 1; }
cd "$1" || exit 1
[ -f LemmaScript-files.txt ] || { echo "no LemmaScript-files.txt in $1; pass the repo root, or create it with one source path per line" >&2; exit 1; }

# Resolve solver: BAYLEAF_PATH > ./node_modules/.bin/bayleaf > ./node_modules/.bin/dafny (Bayleaf) > bayleaf on PATH > dafny on PATH.
solver_bin=""
is_bayleaf=0
if [ -n "${BAYLEAF_PATH:-}" ] && [ -x "$BAYLEAF_PATH" ]; then
  solver_bin="$BAYLEAF_PATH"
  is_bayleaf=1
elif [ -x "./node_modules/.bin/bayleaf" ]; then
  solver_bin="./node_modules/.bin/bayleaf"
  is_bayleaf=1
elif [ -x "./node_modules/.bin/dafny" ] && ./node_modules/.bin/dafny --help 2>&1 | grep -qi "bayleaf"; then
  solver_bin="./node_modules/.bin/dafny"
  is_bayleaf=1
elif command -v bayleaf >/dev/null 2>&1; then
  solver_bin="$(command -v bayleaf)"
  is_bayleaf=1
elif command -v dafny >/dev/null 2>&1; then
  solver_bin="$(command -v dafny)"
  if "$solver_bin" --help 2>&1 | grep -qi "bayleaf"; then
    is_bayleaf=1
  else
    echo "warn: dafny ($solver_bin) does not appear to be bayleaf; add @ontoapp/bayleaf as a devDependency or install from https://github.com/ontospace/bayleaf/releases" >&2
  fi
else
  echo "no bayleaf or dafny executable found; add @ontoapp/bayleaf as a devDependency (see references/toolchain.md)" >&2
  exit 1
fi

# Flaky proofs seen so far failed on more than half of the seeds, so 10 finds them.
N=${2:-10}
z3_args=()
[ "$is_bayleaf" -eq 0 ] && [ -n "${DAFNY_Z3:-}" ] && z3_args=(--solver-path "$DAFNY_Z3")

# Run lsc once so every generated .dfy file is fresh.
LSC_RUN_LOG=false ${LSC:-npx --no-install lsc} check --backend=dafny >/dev/null 2>&1 || \
  echo "warn: lsc check failed on the default seed; run '${LSC:-npx --no-install lsc} check --backend=dafny' in the repo to see why"

status=0
while read -r src timeout extra; do
  [ -z "$src" ] && continue
  case "$src" in
    \#*) continue ;;
    *.tsx) base="${src%.tsx}" ;;
    *.mts) base="${src%.mts}" ;;
    *.cts) base="${src%.cts}" ;;
    *.ts)  base="${src%.ts}" ;;
    *)     base="$src" ;;
  esac
  dfy=$(find . -path "*/${base}.dfy" -not -path "*/node_modules/*" | head -1)
  [ -z "$dfy" ] && { echo "missing $src: no .dfy generated; run lsc check on it"; status=1; continue; }

  # Preserve per-file flags (for example --isolate-assertions) from LemmaScript-files.txt.
  flag_args=()
  for tok in $extra; do
    case "$tok" in
      --*) flag_args+=("$tok") ;;
    esac
  done

  lib=()
  grep -q "Std\." "$dfy" && lib=(--standard-libraries)

  utf_args=(--unicode-char:true)
  if grep -q "string-semantics.*javascript-utf16" "$dfy"; then
    utf_args=(--unicode-char:false --allow-deprecation)
  fi

  bad=""
  for s in $(seq 0 $((N - 1))); do
    if [ "$is_bayleaf" -eq 1 ] || [ ${#lib[@]} -eq 0 ]; then
      seed_args=(--boogie "-randomSeed:$s")
    else
      seed_args=(--solver-option "smt.random_seed=$s")
    fi
    out=$(cd "$(dirname "$dfy")" && "$solver_bin" verify "${utf_args[@]}" "${z3_args[@]}" "${lib[@]}" "${flag_args[@]}" "${seed_args[@]}" "$(basename "$dfy")" 2>&1 | tail -1)
    echo "$out" | grep -q " 0 errors" || bad="$bad $s"
  done
  if [ -n "$bad" ]; then echo "FLAKY $src seeds:$bad"; status=1; else echo "ok    $src"; fi
done < LemmaScript-files.txt
exit $status
