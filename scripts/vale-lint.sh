#!/usr/bin/env bash
# Run Vale prose linting over authored docs and source comments.
#
# Excludes:
#   - Synced/vendored skills and OpenSpec schemas (overwritten by `make sync`,
#     owned upstream)
#   - The humanizer skill (a deliberate catalog of bad-prose examples)
#   - Eval suites (plugins/*/evals/**). A case prompt is written in a real
#     user's voice on purpose — "does this really work" is the phrasing a router
#     has to cope with — and grader rubrics quote fixture text verbatim. Holding
#     either to house prose style would push cases away from natural language,
#     which is the whole point of a routing case. Structure is enforced instead
#     by scripts/check-evals.mjs.
#
# Usage: scripts/vale-lint.sh [extra vale args]   (e.g. --output=line)
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v vale >/dev/null 2>&1; then
  echo "vale not found. Install it (https://vale.sh/docs/install), then run: vale sync" >&2
  exit 127
fi

# Vale's parser and package resolution change between minor versions: 3.27
# skips Python code entirely, so a stale binary reports a clean tree that a
# current one fails.
PINNED="$(tr -d '[:space:]' < .vale-version)"
ACTUAL="$(vale --version | awk '{print $3}')"
if [ -n "$PINNED" ] && [ "$ACTUAL" != "$PINNED" ]; then
  echo "vale $ACTUAL installed; .vale-version pins $PINNED — lint may differ from CI" >&2
fi

# Keep the synced packages in step with the installed binary. A stale
# styles/write-good silently hides rules a newer package adds: the 3.27 pin
# kept write-good v0.4.1, so CI missed the errors 3.30's package reports.
SYNC_MARKER="styles/.synced-for"
if [ ! -d styles/write-good ] || [ "$(cat "$SYNC_MARKER" 2>/dev/null)" != "$ACTUAL" ]; then
  vale sync
  printf '%s\n' "$ACTUAL" >"$SYNC_MARKER"
fi

exec vale \
  --glob='!{plugins/openspec/skills/**,plugins/openspec/schemas/**,plugins/openspec/commands/apply.md,plugins/openspec/commands/archive.md,plugins/openspec/commands/explore.md,plugins/openspec/commands/propose.md,plugins/openspec/commands/sync.md,plugins/openspec/commands/update.md,plugins/humanizer/skills/humanizer/**,plugins/*/evals/**}' \
  "$@" \
  plugins README.md scripts shared
