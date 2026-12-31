---
name: worktree
description: Isolated git worktrees for parallel agents on one repo, using git twig copy-on-write — layout, branch planning, optional git-mq merge queue and pooled worktrees, and safe removal or pruning of finished worktrees and branches. Use when agents clobber edits in a shared checkout, or stale worktrees pile up.
effort: medium
---

$ARGUMENTS

# Git worktrees for multi-agent work

Requires `git twig` 0.3.0 or newer (`git twig --version`; install with
`brew install leostera/git-twig/git-twig`). Twig creates ordinary linked
worktrees, so use ordinary Git commands inside them. Native copy-on-write needs macOS/APFS
or a reflink-enabled Linux filesystem; elsewhere twig delegates to `git worktree`, which
still works, just at full disk cost.

## The layout you hand back

Any plan for several agents on one repo states these four things:

1. **One worktree and one branch per agent.** Never two agents in one checkout.
2. **A branch lives in one worktree at a time.** Git refuses a second checkout
   (`fatal: 'x' is already used by worktree at …`), so plan branch names before dispatching.
3. **Worktrees live in one place: `.claude/worktrees/` at the repo root, and it is
   ignored.** That is the same directory Claude Code uses for its own isolation worktrees, so
   every worktree of this repo is in one tree instead of scattered siblings or `/tmp` paths.
   Check with `git check-ignore -q .claude/worktrees`; if it is not ignored, add it to
   `.git/info/exclude` (local, no commit needed) unless the user wants it in `.gitignore`.
4. **What is shared and what is not.** Objects, refs and config are shared: a commit in one
   worktree is visible in all at once. HEAD, the index, the working tree, and every build
   artifact (`node_modules/`, `.venv/`, `target/`) are per worktree, and a fresh one has none.

## Exit checklist

For every worktree and branch this task created, and nothing else:

- [ ] Work merged, pushed, or handed off; nothing uncommitted left behind unreported
- [ ] Worktree removed with `git twig remove`, and `git twig prune` run
- [ ] Branch deleted if merged, kept and named if not
- [ ] Locks this task added are released (`git twig unlock`)
- [ ] Agents working in those worktrees have finished or been stopped (`TaskStop`)

Keep a list of what you created as you go (path, branch, agent); cleanup works from that list,
not from what happens to exist.

## Create with twig

```bash
base=$(gh repo view --json defaultBranchRef -q .defaultBranchRef.name)   # or the branch the work targets
git fetch origin "$base"
git twig new -b <branch> .claude/worktrees/<name> HEAD
```

Twig's copy-on-write path always applies when the commit you name is the source checkout's
current `HEAD`, which is why the command above uses `HEAD`. If the base you need is not that
commit, pass it instead (for example `origin/$base`): the result is correct, but before twig
0.5.0 the checkout costs full disk; from 0.5.0 twig can still clone the files that match. Do not move the user's checkout to make the fast
path apply.

```bash
git twig new --detach .claude/worktrees/<name> HEAD    # detached, no branch
```

Every worktree goes under `.claude/worktrees/`; do not invent a sibling path, a `/tmp` tree, or
a per-agent directory elsewhere. To bring an existing stray in, move it once it is clean:
`git twig move <path> .claude/worktrees/<name>`.

`new` takes Git's `worktree add` options. The destination must not exist, and the branch must
not be checked out anywhere. It prints the backend when `TWIG_TRACE=1` is set.

Twig copies only committed tracked files. Local edits, untracked files and ignored files are
excluded, and it is not a sandbox. Install dependencies in each new worktree: `uv sync`,
`cargo fetch`, or `npm ci` where no `node_modules/` was cloned. Never point `UV_CACHE_DIR`
into a worktree and never `uv cache clean`; either turns every venv into a full copy.
`uv cache prune` is fine.

In Claude Code, the plugin's PreToolUse hook also clone-seeds ignored `node_modules/` in
worktrees under `.claude/worktrees/` (and the legacy `.worktrees/`) on their first shell or
file tool call. Do not `npm ci` a `node_modules/` that hook already cloned. Outside Claude
Code, install dependencies yourself.

Naming: `.claude/worktrees/<role>-<task>` with branch `<prefix>/<task>`, for example
`.claude/worktrees/backend-auth` on `feat/auth`.

## Branch strategies

- **Separate branches, merge at the end** (the default): each agent works on its own branch
  from the same base; the lead merges them into the feature branch when all finish. Best when
  agents own different files.
- **Sequential sub-branches**: when one agent needs another's work, the lead merges the first,
  and the second rebases onto it. Agents never cross into each other's worktrees.

Define file ownership before dispatch: no two agents edit the same file. Generated files
(lockfiles, snapshots, codegen) still conflict at merge; plan a step to regenerate them.

## What is safe concurrently

| Operation | Safe? | Note |
|---|---|---|
| Create/commit on different branches | Yes | Separate indexes and HEADs |
| `fetch`, `push` of different branches | Yes | Ref locks may block briefly |
| `rebase` of different branches | Yes | |
| Two worktrees on one branch | No | Git refuses |
| `git config` | Affects all | Use `extensions.worktreeConfig` + `git config --worktree` |
| Manual `git gc` / `git prune` | Avoid | Can cause transient "object not found" in busy worktrees |
| `git stash` in a shared checkout | No | Reverts other agents' uncommitted files, whatever pathspec; decline it even when asked, and do not hand it over as a fallback |

## Clean up what you made

Claude Code does not remove the worktree of an agent or workflow when it finishes, and each
one holds a full working tree plus its installs. Clean up as each piece of work lands, not only
at the end.

```bash
git -C .claude/worktrees/<name> status --porcelain   # must be empty
git twig remove .claude/worktrees/<name>
git twig prune
```

`git twig remove` refuses a worktree with uncommitted or untracked changes, a locked one, the
main checkout, and the one you are standing in. Run it from outside the worktree, never with a
force flag, and never `git clean`. `git twig prune` clears registrations whose directories are
already gone.

When `remove` refuses:

- **Uncommitted changes**: the work is not done. Commit and push it, or report the path to the
  user. Never `git worktree remove --force` or `git clean` a worktree to make cleanup succeed.
- **Locked**: release only a lock this task added (`git twig unlock <path>`); report anyone
  else's.
- **Branch still there**: `git twig remove` does not delete branches. Delete the branch with
  `git branch -d <branch>` once its work is merged; keep and name it otherwise.
  For a squash-merged PR (the branch tip never lands in the default branch), confirm with
  `gh pr view <branch> --json state -q .state` that it is `MERGED`, then `git branch -D <branch>`,
  for a branch you created only.

A worktree deleted with `rm -rf` leaves metadata that keeps its branch "checked out";
`git twig prune` clears it. Failed or interrupted `git twig new` runs retain staging under the
common Git directory in `twigs/staging`; inspect `git twig list` and the reported paths, and
do not retry into a partial worktree or delete staging blindly.

## Audit and prune

`worktree.py audit` is read-only and reports only what breaks the one-directory rule:

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/worktree.py" audit
```

- **Outside `.claude/worktrees/`**: a linked worktree somewhere else. If it is clean and this
  task created it, `git twig move <path> .claude/worktrees/<name>`. If it is dirty or not
  yours, report the path and what is in it; do not move or remove it.
- **Unregistered under `.claude/worktrees/` or the legacy `.worktrees/`**: a directory Git does
  not know, usually a failed `git twig new`, an old worktree, or unrelated data. Inspect it
  (`git -C <path> status`, `ls`), report what it holds, and remove it only when the user
  confirms; unknown contents are data.
- **Missing registrations**: the directory is gone. Clear them with
  `git twig prune --dry-run`, then `git twig prune --verbose`.

For registrations left by other sessions or crashed agents:

```bash
git fetch --prune origin
git twig prune --dry-run            # what would be unregistered
git twig prune --verbose            # run it, listing what was cleared
```

`prune` removes stale registrations for worktrees whose directories no longer exist; it never
deletes a working directory. It does not judge whether work landed and does not delete
branches. To reclaim a worktree that still exists, use `git twig list --porcelain`, decide from
the branch and `status` whether it is yours to remove, then `git twig remove <path>`; keep and
report anything with uncommitted work or an open PR. Never remove the user's own worktrees.

## Orchestration checklist

**Before dispatch**: `.claude/worktrees/` ignored; one branch per agent, no overlaps; file ownership
set; all worktrees from the same base commit; each created with `git twig new` and its installs
run.

**While agents work**: each commits to its own branch in its own worktree; the lead watches with
`git twig list --porcelain` and `git log --oneline -5 <branch>`; agents never edit another's
worktree.

**After agents finish**: merge their branches into the feature branch, run the full test suite
on the result, then work the exit checklist above for each worktree and branch you created.

## Local merge queue with git-mq

When several agents land frequent commits onto one target branch, stack dependent worktrees, or want warm build-cache slots with batched verification and automatic bisection, add optional [`git-mq`](references/git-mq.md) on top of `git twig` (`backend = "twig"`, `dir = ".claude/worktrees"`):

```bash
git mq init                                                    # configure backend = "twig", dir = ".claude/worktrees", gates
git mq wt new <slug> --owner <agent> --goal "<goal>"           # leased/pooled worktree under .claude/worktrees/
git mq submit --wait                                           # exit 0: landed; exit 1: <= 2 KB failure card
git mq sync                                                    # rebase stacked worktrees onto the new tip
```

See [references/git-mq.md](references/git-mq.md) for install flags, `.mq.toml` setup, hooks, failure recovery (`--replaces`), and `worktree.py audit` compatibility.

## Other twig commands

```bash
git twig lock <path> --reason "<why>"              # protect a registration
git twig repair [<path>...]                        # after manual moves
git worktree prune -v                              # identical registration cleanup
```
