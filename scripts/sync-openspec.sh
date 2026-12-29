#!/usr/bin/env bash
# Regenerate plugins/openspec from the OpenSpec CLI (npm @fission-ai/openspec).
#
# Runs `openspec init --tools claude --scope project` in a scratch directory at
# the pinned version and copies each skill it writes, byte for byte, into
# plugins/openspec/skills/openspec/references/<short>/: its SKILL.md becomes
# workflow.md, and its own references/ keep their paths, so relative links in
# the text still resolve. Everything is staged first; if the CLI output does
# not have the expected layout, the script fails before touching the plugin.
#
# Never edit the copied files, here or by hand. Local rules (autonomy, when to
# archive, how upstream skill names map to files) live in the hand-written
# skills/openspec/SKILL.md, which takes precedence over the copies.
#
# schemas/spec-driven-tested is `openspec schema fork spec-driven` plus the
# test-plan artifact that scripts/openspec-tested.py adds. That script fails
# when its upstream anchors move, and the result must pass
# `openspec schema validate`.
#
# The pin lives in plugins/openspec/openspec-version, which the plugin's
# SessionStart hook also reads to check the CLI on PATH. commands/ and scripts/
# are hand-written and left alone.
#
# To bump: edit openspec-version, run `make sync-openspec`, read the upstream
# diff against the overrides in SKILL.md, bump the version in
# plugins/openspec/.claude-plugin/plugin.json and marketplace.json, and re-run
# the plugin's evals.
#
# Usage: scripts/sync-openspec.sh
set -euo pipefail
shopt -s nullglob

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/plugins/openspec"
OPENSPEC_VERSION="$(tr -d '[:space:]' <"$DEST/openspec-version")"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

die() {
  echo "sync-openspec: $*" >&2
  exit 1
}

# <upstream skill directory>:<directory under references/>
SKILLS=(
  openspec:guide
  openspec-propose:propose
  openspec-explore:explore
  openspec-apply-change:apply
  openspec-update-change:update
  openspec-sync-specs:sync
  openspec-archive-change:archive
)

# The XDG overrides keep the user's own OpenSpec profile and schemas out of the
# output. They apply to the CLI only: set on npx, they would also move the
# version manager's data directory and make it reinstall Node.
openspec() {
  npx --yes --package "@fission-ai/openspec@$OPENSPEC_VERSION" -- \
    env OPENSPEC_TELEMETRY=0 XDG_DATA_HOME="$TMP/xdg" XDG_CONFIG_HOME="$TMP/config" openspec "$@"
}

# --scope project: the default writes to ~/.agents/skills, outside this repo.
openspec init --tools claude --scope project "$TMP/init" >/dev/null

SRC="$TMP/init/.claude/skills"
STAGE="$TMP/references"
mkdir -p "$STAGE"
found=("$SRC"/*/SKILL.md)
[ "${#found[@]}" -eq "${#SKILLS[@]}" ] ||
  die "expected ${#SKILLS[@]} skills in the openspec init output, found ${#found[@]}: update SKILLS and the routing table in SKILL.md"
for entry in "${SKILLS[@]}"; do
  from="$SRC/${entry%%:*}"
  to="$STAGE/${entry#*:}"
  [ -s "$from/SKILL.md" ] || die "upstream skill missing or empty: ${entry%%:*}"
  cp -RL "$from" "$to"
  mv "$to/SKILL.md" "$to/workflow.md"
done

# Fork from the package copy: XDG_DATA_HOME points at an empty dir, so no
# user-level schema can shadow spec-driven.
TESTED="$TMP/init/openspec/schemas/spec-driven-tested"
(cd "$TMP/init" && openspec schema fork spec-driven spec-driven-tested >/dev/null)
[ -s "$TESTED/schema.yaml" ] || die "openspec schema fork wrote no $TESTED/schema.yaml"
python3 "$ROOT/scripts/openspec-tested.py" "$TESTED" || die "the test-plan addition no longer applies to spec-driven"
(cd "$TMP/init" && openspec schema validate spec-driven-tested >/dev/null) || die "spec-driven-tested fails openspec schema validate"

[ -f "$DEST/skills/openspec/SKILL.md" ] || die "hand-written skills/openspec/SKILL.md missing"
rm -rf "$DEST/skills/openspec/references" "$DEST/schemas"
mv "$STAGE" "$DEST/skills/openspec/references"
mkdir -p "$DEST/schemas"
cp -R "$TESTED" "$DEST/schemas/spec-driven-tested"

echo "openspec $OPENSPEC_VERSION synced -> plugins/openspec"
