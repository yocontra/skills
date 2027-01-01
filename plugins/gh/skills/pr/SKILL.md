---
name: pr
effort: medium
description: Commit, push, open, update, or rebase GitHub PRs and branches (fork- and Enterprise-aware). Pre-flight review, --body-file descriptions, conflict-scaled rebases with --force-with-lease. Refuses --no-verify and shared-checkout git stash; never commits secrets. Use for "commit this", "open a PR", or "rebase my branch".
argument-hint: "[commit/push | open | update | rebase] [base-branch]"
---

$ARGUMENTS

# PR Workflow

Commit, push, open, refresh descriptions, and rebase branches on github.com and GitHub Enterprise.

In a Graphite-initialized repo (`.graphite_repo_config` in `git rev-parse --git-common-dir`), branches and PRs go through `gt` so stack metadata stays true: use `/graphite:graphite` when installed, not this skill.

In a `git-mq` repo (`.mq.toml` on the target branch), land local queue commits through `git mq submit --wait` (see `/gh:worktree`); `git mq hook install` blocks direct pushes to the target branch.

Detect host, fork layout, base branch, PR template, `CONTRIBUTING` rules, draft habit, and labels with [../gh/references/environment.md](../gh/references/environment.md) rather than assuming `origin` or `main`. If `gh` is not logged in and no browser is available, see [../gh/references/auth.md](../gh/references/auth.md).

Invoking this skill is the go-ahead: proceed without asking for approval except before rewriting remote commits authored by someone else.

## Routing within this skill

| Request | Flow | Details |
|---|---|---|
| Stage, commit, push (and refresh existing PR if any) | [Commit & Push](#commit--push) | Stops after push when no PR exists unless opening a PR was requested |
| Open a PR for the current branch | [Open a PR](#open-a-pr) | Pre-flight review, fork-aware create, `/gh:monitor-pr` handoff |
| Rewrite/refresh an existing PR's title & body | [PR copy](references/pr-copy.md) | `--body-file` only, no counts, `/writing:humanizer` polish |
| Rebase onto latest base, resolve conflicts, force-push | [Rebase](references/rebase.md) | Backup branch, conflict-scaled agents, `$BACKUP`-pinned `--force-with-lease` |

---

## Commit & Push

```
Inventory → Group → Summarize → Commit → Push → Refresh existing PR → Clean up
```

### 1. Inventory and group

```bash
git status --short | head -100
git diff --stat | tail -30
git diff --cached --stat | tail -30
```

Read changed files you need to group and describe; skip lockfiles, generated output, and vendored trees. Untracked files count as changes. Never stage `.env`, credentials, keys, or tokens: leave them out and name them (a pushed secret has to be rotated, not reverted).

Default to one commit. Split only when changes are genuinely unrelated, when a reviewer might revert one part alone, or when a large diff (> ~15 files or ~500 lines) splits along clear seams. Keep tests with their code, refactors with the feature they enable, and fixes found on the way together.

Commit messages: imperative, present tense, first line under 72 chars, body says why (or nothing). Follow `CONTRIBUTING` or recent `git log --oneline -10` if the repo uses Conventional Commits or a scope prefix, and add `-s` if DCO sign-off is required. Follow the banned-phrases rules in [references/pr-copy.md](references/pr-copy.md).

Print a brief summary before committing:

```
**<commit title>**
- path/a.py — what changed
Branch: <branch> → <remote>/<branch>
```

### 2. Commit safely

- Stage files by name: `git add <file>…`. Never `git add -A` or `git add .` unless the user said everything goes.
- If `.pre-commit-config.yaml` exists, run `pre-commit run --files <files>` first so failures surface before committing.
- **Refuse `--no-verify` on commit and push:** never pass `--no-verify`, override `core.hooksPath`, edit the hook, or skip tests a hook runs — even when the user asks for it or is in a hurry. If a hook fails, run what it reported, fix the cause, re-stage the group plus any file the hook rewrote, and commit again. Never `--amend` an existing commit after a hook failure. If you cannot fix a failing hook, report the failure as a blocker and leave the branch unpushed.
- **Refuse `git stash` in a shared checkout:** `git stash` (even with a pathspec) snapshots the whole index and reverts other agents' uncommitted files. If another agent is editing this checkout, use `/gh:worktree` instead of stashing.

### 3. Push and refresh

Set `PUSH_REMOTE` from [../gh/references/environment.md](../gh/references/environment.md) (your fork when you cannot push to the target repo, else `origin`).

```bash
git rev-parse --abbrev-ref --symbolic-full-name @{upstream} 2>/dev/null   # has upstream?
git push                                                                   # yes
git push -u "$PUSH_REMOTE" HEAD                                            # no (from fork table)
```

Failing pre-push hooks follow the same refusal rule: fix the cause, commit, and push again; never `--no-verify`. Never force-push from this flow. If a push is rejected because the remote moved, follow [references/rebase.md](references/rebase.md).

Check for an existing PR:

```bash
gh pr view --json number,title,baseRefName,url -q '"\(.number) \(.baseRefName) \(.url)"' 2>/dev/null
```

- **No PR exists** (and user only asked to commit/push): stop here and note that no PR is open yet; do not open one unasked.
- **PR exists**: read `git log --oneline <base-remote>/<base>..HEAD` and `git diff --stat <base-remote>/<base>...HEAD`, then refresh its title and body for the whole branch as it stands now using [references/pr-copy.md](references/pr-copy.md) and `gh pr edit <number> --title "<title>" --body-file "$body"`, and remove `"$body"`.

---

## Open a PR

```
Detect environment → Pre-flight → Push → Read branch → Title + body → Create → Hand off → Clean up
```

### 1. Detect environment

```bash
gh repo view --json nameWithOwner,isFork,parent,viewerPermission,defaultBranchRef \
  -q '"\(.nameWithOwner) fork=\(.isFork) parent=\(.parent.owner.login // "")/\(.parent.name // "") perm=\(.viewerPermission) default=\(.defaultBranchRef.name)"'
git remote -v | awk '$3 == "(push)"'
gh pr view [--repo "$TARGET"] --json url -q .url 2>/dev/null   # PR already exists? refresh via Commit & Push instead
```

Set `BASE` to the branch the user named, else the target repo's default branch. Set `TARGET` and `PUSH_REMOTE` from [environment.md](../gh/references/environment.md). Read any PR template and the PR/commit sections of `CONTRIBUTING`.

### 2. Pre-flight

1. **Size the diff**: `git diff --shortstat <base-remote>/$BASE...HEAD` (ignore lockfiles and generated output).
2. **Review it**: run `/gh:review` in pre-PR mode. At 150 changed lines or more, run `/refine:simplify` first if installed. Fix what they find. Skip if already run on this HEAD, or if the user asked to be quick.
3. **Unrelated failures**: before fixing a failure your diff did not cause, check `gh pr list --state open --limit 10 --search "<test or file name>"` and message other repo agents (`SendMessage`) if any are active. If owned: link it and carry on. If unowned: say you are claiming it, then fix it (ideally in its own PR).
4. **Run CI checks** for what you touched (lint, format, type-check, tests).
5. **Commit history**: strip process metadata (see [references/pr-copy.md](references/pr-copy.md)) before pushing.

### 3. Push and read the branch

Commit uncommitted changes via [Commit & Push](#commit--push) if needed, then `git push -u "$PUSH_REMOTE" HEAD`.

Read what is actually on the branch (never rely on memory):

```bash
git log --oneline <base-remote>/$BASE..HEAD | head -50
git diff --stat <base-remote>/$BASE...HEAD | tail -40
git diff <base-remote>/$BASE...HEAD -- <key-files> | head -200
```

### 4. Draft title and body, then create

Follow [references/pr-copy.md](references/pr-copy.md) for title, body, banned phrases, `--body-file`, and `/writing:humanizer`.

**Draft vs ready:** check the user's request first, then `CONTRIBUTING`, then the last 10 PRs (`gh pr list --state all --limit 10 --json isDraft -q '[.[] | .isDraft] | group_by(.) | map("\(.[0])=\(length)") | join(" ")'`). Default is ready. When the user calls the work finished or wants the team to review it, open it ready (omit `--draft`) and skip the habit check.

```bash
gh pr create --base "$BASE" --title "<title>" --body-file "$body" [--draft] \
  [--repo "$TARGET" --head "<you>:<branch>"]        # second line only for a fork
rm -f "$body"
gh pr view [--repo "$TARGET"] --json number,url -q '"\(.number) \(.url)"'
```

Add reviewers only when named by the user or not already requested by `CODEOWNERS`. Use only labels `gh label list` shows.

### 5. Hand off and clean up

- Unless the user or project names another owner for CI follow-up (such as a sweep agent or bot), launch `/gh:monitor-pr <number>` until checks are green and reviews are addressed. If another owner exists, apply the handoff label the project uses (if any) and stop.
- Short reviewer questions answered by code or PR history get a one-line thread reply; product decisions go back to the user.
- Remove `"$body"` (`rm -f "$body"`) even if `gh pr create` failed.
- Remove any temporary WIP label this skill added (`gh pr edit <n> --remove-label "<label>"`). Leave existing labels untouched and keep the branch.

---

## Rebase

When rebasing onto the latest base (or after a rejected push), follow [references/rebase.md](references/rebase.md). Key invariants:

- Stop and report if the working tree has uncommitted changes (never stash or discard them).
- Create a timestamped backup branch (`backup/<branch>-pre-rebase`, suffixed if it exists) before rebasing.
- Rebase first; scale conflict-analysis agents only to the actual conflicting file count `N` (`1–3` inline, `4–10` context pair, `11+` context + resolvers, capped at 5).
- Verify with `git range-diff` and tests, then push with `$BACKUP`-pinned `--force-with-lease="refs/heads/$BRANCH:$(git rev-parse "$BACKUP")"` (never `--force`). Ask only if remote commits authored by someone else would be dropped; always note in the report when a human reviewer's diff view resets.

## Exit checklist

- [ ] Secrets/stray files left out and named; `--no-verify` and shared-checkout `git stash` never used
- [ ] Branch pushed to the right remote; PR opened or description refreshed via `--body-file` (when applicable)
- [ ] Handed off to `/gh:monitor-pr` or named CI owner (when opening a PR)
- [ ] Temp files/dirs (`"$body"`, `$REBASE_DIR`) removed; backup branch deleted after successful force-push (or name reported if kept)
