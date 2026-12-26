#!/usr/bin/env bash
# Regenerate plugins/openspec from the OpenSpec CLI (npm @fission-ai/openspec).
#
# Runs `openspec init --tools claude` in a scratch directory at the pinned
# version, builds the plugin's skill references and commands in a staging
# directory, and only then replaces the generated files in the plugin. If the
# CLI output does not have the expected layout, or an edit below no longer
# applies, it fails before touching anything.
#
# The pin lives in plugins/openspec/openspec-version, which the plugin's
# SessionStart hook also reads to check the CLI on PATH.
#
# Changes to the upstream text, and nothing else:
#   1. Inside a plugin, commands are namespaced by plugin name, so every
#      `/opsx:` becomes `/openspec:`, and each command's frontmatter `name`
#      becomes its file name. The 6 upstream skills are staged without YAML
#      frontmatter into plugins/openspec/skills/openspec/references/<short>.md.
#   2. EDITS below: the findings scripts/check-cost.mjs raises against the
#      upstream skill bodies and commands, when to archive (in the PR that
#      lands the work, before it merges, never in a follow-up after merge),
#      archive's confirmation prompt turned into stop-and-report
#      (CLAUDE.md -> Autonomy), and the sync.md link in archive.md. Each edit
#      must change its file; when upstream fixes one, the sync fails and the
#      edit should be deleted.
#   3. schemas/spec-driven-tested is `openspec schema fork spec-driven` plus the
#      test-plan artifact that scripts/openspec-tested.py adds. That script
#      fails when its upstream anchors move, and the result must pass
#      `openspec schema validate`.
# The hand-written skills/openspec/SKILL.md, commands/setup.md, and scripts/ are
# left alone.
#
# To bump: edit openspec-version, run `make sync-openspec`, bump the version
# in plugins/openspec/.claude-plugin/plugin.json and marketplace.json, and re-run
# the plugin's evals.
#
# Usage: scripts/sync-openspec.sh
set -euo pipefail
shopt -s nullglob

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/plugins/openspec"
OPENSPEC_VERSION="$(tr -d '[:space:]' <"$DEST/openspec-version")"
HAND_WRITTEN="setup.md"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# file (relative to the staged plugin) <TAB> sed expression
EDITS=(
  $'skills/openspec/references/propose.md\ts/\\*\\*IMPORTANT\\*\\*: //g'
  $'skills/openspec/references/explore.md\ts/\\*\\*IMPORTANT: /**/'
  $'skills/openspec/references/explore.md\ts/ Think deeply\\.//'
  $'commands/propose.md\ts/\\*\\*IMPORTANT\\*\\*: //g'
  $'commands/explore.md\ts/\\*\\*IMPORTANT: /**/'
  $'commands/explore.md\ts/ Think deeply\\.//'
  # When to archive: in the PR that lands the work, so nothing is left to do after merge.
  $'skills/openspec/references/archive.md\ts/^Archive a completed change in the experimental workflow\\.$/& Archive it in the PR that lands the change\'s last spec changes (for a stack, its last PR), before that PR merges, so the archive and the synced main specs merge with the work. Never leave it for a follow-up after merge./'
  $'skills/openspec/references/archive.md\ts/`openspec-sync-specs` workflow/[sync.md](sync.md) (`\\/openspec:sync`) workflow/g'
  $'commands/archive.md\ts/^Archive a completed change in the experimental workflow\\.$/& Archive it in the PR that lands the change\'s last spec changes (for a stack, its last PR), before that PR merges, so the archive and the synced main specs merge with the work. Never leave it for a follow-up after merge./'
  $'skills/openspec/references/apply.md\ts/suggest archive$/suggest archiving it in this same PR, before it merges/'
  $'skills/openspec/references/apply.md\ts|You can archive this change with `/openspec:archive`\\.|Archive it with `/openspec:archive` in this same PR, before it merges, so the archive lands with the work.|'
  $'commands/apply.md\ts/suggest archive$/suggest archiving it in this same PR, before it merges/'
  $'commands/apply.md\ts|You can archive this change with `/openspec:archive`\\.|Archive it with `/openspec:archive` in this same PR, before it merges, so the archive lands with the work.|'
  # Autonomy (CLAUDE.md): incomplete work is a stop-and-report, not a confirmation prompt.
  $'skills/openspec/references/archive.md\ts/^   - Ask the user to confirm they want to proceed$/   - Proceed only if the request says to archive anyway; otherwise stop and report what is incomplete/'
  $'skills/openspec/references/archive.md\t/^   - Proceed if user confirms$/d'
  $'commands/archive.md\ts/^   - Prompt user for confirmation to continue$/   - Proceed only if the request says to archive anyway; otherwise stop and report what is incomplete/'
  $'commands/archive.md\t/^   - Proceed if user confirms$/d'
  # Autonomy: invoking update is the request to revise, so it applies edits and reports them.
  $'skills/openspec/references/update.md\ts/^     3\. Include the new file in step 5\'s proposed revisions and create it only after the user confirms\.$/     3. Create the new file as part of step 5./'
  $'skills/openspec/references/update.md\ts/^     4\. After confirmation, immediately before creation, refresh/     4. Immediately before creation, refresh/'
  $'skills/openspec/references/update.md\ts/honor the confirmed path and these guardrails/honor the planned path and these guardrails/'
  $'skills/openspec/references/update.md\ts/If any check fails or the confirmed draft is no longer valid, stop and reconcile with the user rather than/If any check fails or the planned draft is no longer valid, stop and report the conflict rather than/'
  $'skills/openspec/references/update.md\ts/^5\. \*\*Confirm and apply, one artifact at a time\*\*$/5. **Apply, one artifact at a time**/'
  $'skills/openspec/references/update.md\ts/^   - Show each proposed revision and why - including the requested edit drafted in step 4\. Write only after the user confirms\.$/   - Apply each revision, including the requested edit drafted in step 4, and report what changed and why./'
  $'skills/openspec/references/update.md\ts/^- Confirm every edit with the user before writing\.$/- Report every edit you made, with its reason./'
  $'commands/update.md\ts/^     3\. Include the new file in step 5\'s proposed revisions and create it only after the user confirms\.$/     3. Create the new file as part of step 5./'
  $'commands/update.md\ts/^     4\. After confirmation, immediately before creation, refresh/     4. Immediately before creation, refresh/'
  $'commands/update.md\ts/honor the confirmed path and these guardrails/honor the planned path and these guardrails/'
  $'commands/update.md\ts/If any check fails or the confirmed draft is no longer valid, stop and reconcile with the user rather than/If any check fails or the planned draft is no longer valid, stop and report the conflict rather than/'
  $'commands/update.md\ts/^5\. \*\*Confirm and apply, one artifact at a time\*\*$/5. **Apply, one artifact at a time**/'
  $'commands/update.md\ts/^   - Show each proposed revision and why - including the requested edit drafted in step 4\. Write only after the user confirms\.$/   - Apply each revision, including the requested edit drafted in step 4, and report what changed and why./'
  $'commands/update.md\ts/^- Confirm every edit with the user before writing\.$/- Report every edit you made, with its reason./'
  # Autonomy: archive runs sync assessment and syncs inline without a confirmation menu.
  $'skills/openspec/references/archive.md\ts/Show a combined summary before prompting\./Show the combined summary in the report./'
  $'skills/openspec/references/archive.md\ts/^   \*\*Prompt options:\*\*$/   **Sync routing (no prompt):**/'
  $'skills/openspec/references/archive.md\ts/^   - If any capability is sync-blocked: explain why and offer only "Archive without syncing", "Cancel"$/   - If any capability is sync-blocked: stop and report why (archive without syncing only if the request explicitly asked to skip sync)./'
  $'skills/openspec/references/archive.md\ts/^   - Otherwise, if changes needed: "Sync now (recommended)", "Archive without syncing"$/   - Otherwise, if changes needed: sync inline and verify (below) unless the request explicitly asked to skip sync, then proceed to archive./'
  $'skills/openspec/references/archive.md\ts/^   - Otherwise, if already synced: "Archive now", "Sync anyway", "Cancel"$/   - Otherwise, if already synced: proceed straight to step 5 (archive) without prompting./'
  $'skills/openspec/references/archive.md\t/^   Route on the answer:$/d'
  $'skills/openspec/references/archive.md\t/^   - "Cancel" — stop, do not archive$/d'
  $'skills/openspec/references/archive.md\t/^   - "Archive without syncing" or "Archive now" — proceed to archive$/d'
  $'skills/openspec/references/archive.md\t/^   - "Sync now" or "Sync anyway" — sync, then verify/d'
  $'skills/openspec/references/archive.md\t/^   - Anything else — ask again rather than archiving$/d'
  $'skills/openspec/references/archive.md\ts/^   Before a selected sync writes any main spec, run$/   Before syncing writes any main spec, run/'
  $'skills/openspec/references/archive.md\ts/^- Don\'t block archive on warnings - just inform and confirm$/- On incomplete artifacts or tasks, stop and report what is incomplete unless the request explicitly says to archive anyway/'
  $'skills/openspec/references/archive.md\ts/^- If delta specs exist, always run the sync assessment and show the combined summary before prompting$/- If delta specs exist, always run the sync assessment, sync when needed unless skipped by the request, and include the combined summary in the report/'
  $'commands/archive.md\ts/Show a combined summary before prompting\./Show the combined summary in the report./'
  $'commands/archive.md\ts/^   \*\*Prompt options:\*\*$/   **Sync routing (no prompt):**/'
  $'commands/archive.md\ts/^   - If any capability is sync-blocked: explain why and offer only "Archive without syncing", "Cancel"$/   - If any capability is sync-blocked: stop and report why (archive without syncing only if the request explicitly asked to skip sync)./'
  $'commands/archive.md\ts/^   - Otherwise, if changes needed: "Sync now (recommended)", "Archive without syncing"$/   - Otherwise, if changes needed: sync inline and verify (below) unless the request explicitly asked to skip sync, then proceed to archive./'
  $'commands/archive.md\ts/^   - Otherwise, if already synced: "Archive now", "Sync anyway", "Cancel"$/   - Otherwise, if already synced: proceed straight to step 5 (archive) without prompting./'
  $'commands/archive.md\t/^   Route on the answer:$/d'
  $'commands/archive.md\t/^   - "Cancel" — stop, do not archive$/d'
  $'commands/archive.md\t/^   - "Archive without syncing" or "Archive now" — proceed to archive$/d'
  $'commands/archive.md\t/^   - "Sync now" or "Sync anyway" — sync, then verify/d'
  $'commands/archive.md\t/^   - Anything else — ask again rather than archiving$/d'
  $'commands/archive.md\ts/^   Before a selected sync writes any main spec, run$/   Before syncing writes any main spec, run/'
  $'commands/archive.md\ts/^- Don\'t block archive on warnings - just inform and confirm$/- On incomplete artifacts or tasks, stop and report what is incomplete unless the request explicitly says to archive anyway/'
  $'commands/archive.md\ts/^- If delta specs exist, always run the sync assessment and show the combined summary before prompting$/- If delta specs exist, always run the sync assessment, sync when needed unless skipped by the request, and include the combined summary in the report/'
  # Autonomy: finish removing stale propose-and-confirm phrasing in update.
  $'skills/openspec/references/update.md\ts/Draft the requested edit in the conversation, not in files\./Plan the requested edit before writing files./'
  $'skills/openspec/references/update.md\ts/Propose revisions to files that already exist/Plan revisions to files that already exist/'
  $'skills/openspec/references/update.md\ts/and propose no revisions\.$/and make no revisions./'
  $'skills/openspec/references/update.md\t/^   - If the user rejects a revision, do not write it - leave that artifact unchanged\.$/d'
  $'skills/openspec/references/update.md\ts/ (and which proposed revisions were rejected)//'
  $'skills/openspec/references/update.md\ts/confirmed concrete path/planned concrete path/'
  $'commands/archive.md\ts/^allowed-tools: Bash(openspec:\\*)$/allowed-tools: Bash(openspec:*) Bash(mkdir:*) Bash(mv:*)/'
  $'skills/openspec/references/archive.md\ts/^- If sync is requested, run the \\[sync\\.md\\](sync\\.md) (`\\/openspec:sync`) workflow inline (agent-driven)$/- When delta specs need syncing (unless skipped by the request), run the [sync.md](sync.md) (`\\/openspec:sync`) workflow inline (agent-driven)/'
  $'commands/archive.md\ts/^- If sync is requested, run the `\\/openspec:sync` workflow inline (agent-driven)$/- When delta specs need syncing (unless skipped by the request), run the `\\/openspec:sync` workflow inline (agent-driven)/'
  $'commands/update.md\ts/Draft the requested edit in the conversation, not in files\./Plan the requested edit before writing files./'
  $'commands/update.md\ts/Propose revisions to files that already exist/Plan revisions to files that already exist/'
  $'commands/update.md\ts/and propose no revisions\.$/and make no revisions./'
  $'commands/update.md\t/^   - If the user rejects a revision, do not write it - leave that artifact unchanged\.$/d'
  $'commands/update.md\ts/ (and which proposed revisions were rejected)//'
  $'commands/update.md\ts/confirmed concrete path/planned concrete path/'
)

die() { echo "sync-openspec: $*" >&2; exit 1; }

short_skill_name() {
  case "$1" in
    openspec-propose) echo propose ;;
    openspec-explore) echo explore ;;
    openspec-apply-change) echo apply ;;
    openspec-update-change) echo update ;;
    openspec-sync-specs) echo sync ;;
    openspec-archive-change) echo archive ;;
    *) die "unexpected upstream skill directory: $1" ;;
  esac
}

openspec() { OPENSPEC_TELEMETRY=0 XDG_DATA_HOME="$TMP/xdg" npx --yes "@fission-ai/openspec@$OPENSPEC_VERSION" "$@"; }

openspec init --tools claude "$TMP/init" >/dev/null

skills=("$TMP"/init/.claude/skills/*/SKILL.md)
commands=("$TMP"/init/.claude/commands/opsx/*.md)
[ ${#skills[@]} -gt 0 ] || die "no .claude/skills/*/SKILL.md in the openspec init output"
[ ${#commands[@]} -gt 0 ] || die "no .claude/commands/opsx/*.md in the openspec init output"
for f in "${skills[@]}" "${commands[@]}"; do
  [ -s "$f" ] || die "empty file in the openspec init output: ${f#"$TMP/init/"}"
done

STAGE="$TMP/stage"
mkdir -p "$STAGE/skills/openspec/references" "$STAGE/commands"

for src in "${skills[@]}"; do
  name="$(basename "$(dirname "$src")")"
  short="$(short_skill_name "$name")"
  awk '
    NR==1 && $0=="---" { in_fm=1; next }
    in_fm && $0=="---" { in_fm=0; skip_blank=1; next }
    in_fm { next }
    skip_blank && $0=="" { next }
    { skip_blank=0; gsub(/\/opsx:/, "/openspec:"); print }
  ' "$src" >"$STAGE/skills/openspec/references/$short.md"
done

for src in "${commands[@]}"; do
  name="$(basename "$src" .md)"
  [ "$name.md" != "$HAND_WRITTEN" ] || die "upstream now generates commands/$HAND_WRITTEN, which is hand-written here"
  sed -e 's#/opsx:#/openspec:#g' \
      -e "2,/^---\$/s#^name: .*#name: \"$name\"#" \
      "$src" >"$STAGE/commands/$name.md"
done

for edit in "${EDITS[@]}"; do
  file="$STAGE/${edit%%$'\t'*}"
  expr="${edit#*$'\t'}"
  [ -f "$file" ] || die "edit target missing: ${edit%%$'\t'*}"
  before="$(cksum <"$file")"
  sed -i.bak -e "$expr" "$file" && rm "$file.bak"
  [ "$(cksum <"$file")" != "$before" ] || die "edit no longer applies to ${edit%%$'\t'*}: $expr"
done

# Fork from the package copy: XDG_DATA_HOME points at an empty dir, so no
# user-level schema can shadow spec-driven.
TESTED="$TMP/init/openspec/schemas/spec-driven-tested"
(cd "$TMP/init" && openspec schema fork spec-driven spec-driven-tested >/dev/null)
[ -s "$TESTED/schema.yaml" ] || die "openspec schema fork wrote no $TESTED/schema.yaml"
python3 "$ROOT/scripts/openspec-tested.py" "$TESTED" || die "the test-plan addition no longer applies to spec-driven"
(cd "$TMP/init" && openspec schema validate spec-driven-tested >/dev/null) || die "spec-driven-tested fails openspec schema validate"
mkdir -p "$STAGE/schemas"
cp -R "$TESTED" "$STAGE/schemas/spec-driven-tested"

[ -f "$DEST/skills/openspec/SKILL.md" ] || die "hand-written skills/openspec/SKILL.md missing"
rm -rf "$DEST/skills/openspec/references"
mkdir -p "$DEST/skills/openspec"
mv "$STAGE/skills/openspec/references" "$DEST/skills/openspec/references"
mkdir -p "$DEST/commands"
find "$DEST/commands" -name '*.md' ! -name "$HAND_WRITTEN" -delete
cp "$STAGE"/commands/*.md "$DEST/commands/"
rm -rf "$DEST/schemas"
mv "$STAGE/schemas" "$DEST/schemas"

echo "openspec $OPENSPEC_VERSION synced -> plugins/openspec"
