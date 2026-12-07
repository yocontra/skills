#!/bin/sh
# SessionStart: warn when the openspec CLI is missing or older than the pinned
# version. The pin is a minimum: a newer CLI passes silently. Prints one line
# with the install command and always exits 0. It never installs anything and
# never blocks the session. The pin is ../openspec-version.
root="${CLAUDE_PLUGIN_ROOT:-$(dirname "$0")/..}"
pin="$(tr -d '[:space:]' <"$root/openspec-version" 2>/dev/null)"
[ -n "$pin" ] || exit 0

have="$(OPENSPEC_TELEMETRY=0 openspec --version 2>/dev/null | head -n 1 | tr -cd '0-9A-Za-z.+-')"

# True when $1 >= $2, comparing the leading numeric dotted part of each.
at_least() {
  awk -v a="$1" -v b="$2" 'BEGIN {
    sub(/[^0-9.].*/, "", a); sub(/[^0-9.].*/, "", b)
    if (a == "") exit 1
    na = split(a, x, "."); nb = split(b, y, ".")
    n = na > nb ? na : nb
    for (i = 1; i <= n; i++) {
      if (x[i] + 0 > y[i] + 0) exit 0
      if (x[i] + 0 < y[i] + 0) exit 1
    }
    exit 0
  }'
}

[ -n "$have" ] && at_least "$have" "$pin" && exit 0

fix="npm install -g @fission-ai/openspec@$pin"
if [ -z "$have" ]; then
  msg="openspec plugin: the openspec CLI is not on PATH. Install it: $fix"
else
  msg="openspec plugin: openspec CLI is $have, the plugin needs $pin or newer. Run: $fix"
fi
printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$msg" "$msg"
exit 0
