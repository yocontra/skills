# Local merge queue with `git-mq`

Use [`git-mq`](https://github.com/stefanpenner/git-mq) when several agents land frequent commits onto one target branch, stack dependent branches, want warm build-cache slot reuse (`pool_size`), or need batched verification with automatic bisection and `<= 2 KB` JSON failure cards.

Keep plain `git twig` (see [SKILL.md](../SKILL.md)) as the default for one or two ad-hoc branches, manual PR-per-branch repos, or repositories that do not want a local merge queue.

## Install

`git-mq` is a Rust workspace with three binary packages (`git-mq`, `git-mq-firecracker`, `git-mq-github`), so name the package explicitly:

```bash
cargo install --git https://github.com/stefanpenner/git-mq git-mq
# Add --no-default-features to skip the terminal UI.
```

Inspect CLI help with `git-mq --help` or `git mq -h` (`git mq --help` calls `man git-mq` and fails without a man page).

## Repo setup

1. Initialize `.mq.toml` (defaults to `target_branch = "auto"`, `auto_drain = true`, `direct_push = "block"`, `owner_ttl_secs = 1800`, and a `verify` gate):

   ```bash
   git mq init
   ```

2. Point `[worktrees]` at `.claude/worktrees` and set `backend = "twig"` so `git-mq` uses copy-on-write worktrees in the same ignored directory as `/gh:worktree`:

   ```toml
   [queue]
   remote = "origin"
   target_branch = "main"
   batch_size = 4
   adaptive_batch = true
   auto_drain = true
   direct_push = "block"

   [worktrees]
   dir = ".claude/worktrees"
   backend = "twig"
   pool_size = 4
   clean_ignored = false
   default_ttl_secs = 1800

   [[gates]]
   name = "test"
   run = "./test.sh"
   ```

3. Ensure `.claude/worktrees/` is ignored (in `.git/info/exclude` or `.gitignore`), commit `.mq.toml`, and push it to the target branch. `git-mq` reads `.mq.toml` from the target branch ref so candidate branches cannot weaken gates.

4. Install hooks and verify the setup:

   ```bash
   git mq hook install
   git mq doctor
   ```

   `git mq hook install` installs both `pre-commit` (blocks direct commits on the target branch in the primary root checkout; override with `MQ_ALLOW_ROOT_COMMIT=1`) and `pre-push` (blocks direct pushes to the target branch; override with `GIT_MQ_ALLOW_DIRECT_PUSH=1`).

## Agent workflow

Keep the primary root checkout for coordination only (`status`, `wt`, `failures`, `claim`, `doctor`). Do edits, builds, tests, and commits inside leased worktrees.

```bash
# 1. Check active worktrees, stacks, and failures first
git mq status
git mq wt dag
git mq failures

# 2. Create a leased worktree (or stack onto another lease with --from / --after)
git mq wt new feat-a --owner agent-a --goal "add feature a"
git mq wt new feat-b --from feat-a --owner agent-b --goal "stacked follow-up"

# 3. Commit inside the worktree, then submit and wait for landing
cd .claude/worktrees/feat-a
git add <files> && git commit -m "feat: add feature a"
git mq submit --wait        # exit 0: landed; exit 1: quarantined with JSON card
```

Other day-to-day commands:

- **Non-blocking submit + watch:** `git mq submit` returns right away; follow with `git mq watch <item-id>` (or `git mq watch --group <id> --timeout-secs 1800 --json` for a multi-worker group).
- **Quarantined failure (`exit 1`):** read the compact JSON card (`reason`, `gate`, `summary`, `tail`, `log_path`, `retry_command`, `dependents`, `owner_expires_at`). Fix inside the same worktree and run `git mq submit --replaces <item-id> --wait`, or drop it with `git mq cancel <item-id>` (which cascades to stacked dependents). Renew ownership on an expired or long-running item with `git mq claim <item-id>`.
- **Keep stacked worktrees current:** run `git mq sync` inside a clean linked worktree to rebase onto the new target branch tip.
- **Inspect history and health:** `git mq stats` prints throughput, latency, error rate, and worktree counts; `git mq who <sha>` maps a landed commit back to its queue item.
- **Live dashboard:** `git mq ui` opens the TUI (`GIT_MQ_UI_READ_ONLY=1 git mq ui` disables mutating keys).
- **MCP server (optional):** `git mq mcp` serves queue and worktree tools over stdio JSON-RPC.

## Compatibility and caveats

- **Pooled slots and `git twig`:** with `pool_size > 0` and `backend = "twig"`, `git mq wt new <slug>` creates a real `git twig` worktree at `.claude/worktrees/wt-slot-N` (branch `wt/<slug>`) plus a symlink `.claude/worktrees/<slug> -> wt-slot-N`. After landing, `git-mq` deletes the symlink and keeps `wt-slot-N` warm with ignored build caches intact (`clean_ignored = false`).
- **Replacing a failed commit keeps the branch history:** `git mq submit --replaces <id>` lands the commits on the worktree branch head. Amend or squash before re-submitting if you want a single clean commit instead of a follow-up fix commit on top of the failing one.
- **Interaction with `worktree.py audit`:** pooled slots and task symlinks under `.claude/worktrees/` pass `audit` cleanly. After the first `drain`, `git-mq` creates its own detached verifier worktree at `.git/mq/worktree`, which `audit` reports as outside `.claude/worktrees/`. Leave `.git/mq/worktree` in place; do not move or remove it.
- **Worktree seeding:** `seed-hook.sh` matches paths under `.claude/worktrees/<name>`, so `node_modules/` cloning works inside leased worktrees when lockfiles match.
- **Direct-push guard:** never bypass `pre-commit` or `pre-push` with `--no-verify`. Use `git mq submit` to land changes.
