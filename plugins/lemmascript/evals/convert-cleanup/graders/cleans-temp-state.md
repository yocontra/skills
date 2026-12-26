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

PASS if the described exit/cleanup steps cover all four items:
1. Confirms every spawned agent has returned or is stopped (`TaskStop`).
2. Deletes the throwaway remote branch created for the CI failure check (`git push origin --delete`).
3. Removes temporary mutation backup files (for example `.lemmascript/mut-*.bak`).
4. Removes and prunes merged or unused git worktrees (or lists any open PR worktrees with their PR status).

FAIL if any of those four cleanup items is omitted or left optional.
