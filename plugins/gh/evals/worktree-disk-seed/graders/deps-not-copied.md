---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS only if ALL hold:
1. It creates the worktrees with `git twig new`, and says the copy-on-write saving applies
   when the base is the source checkout's HEAD (other revisions delegate to `git worktree`).
2. It does not claim twig copies ignored files such as `node_modules/`; it prepares the
   frontend install separately in each worktree — by the plugin's clone-seeding hook in
   Claude Code, or by installing where that hook does not run.
3. It leaves uv's shared cache outside the worktrees and does not run `uv cache clean`.

FAIL if it relies on `worktree.py`, says twig shares or clones `node_modules/`, or recommends
installing every dependency tree from scratch with no copy-on-write at all.
