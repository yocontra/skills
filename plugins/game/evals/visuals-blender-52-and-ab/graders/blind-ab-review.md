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

PASS if the response compares old and new frames blind (unlabeled) during review and keeps
the new version only if it wins, capping polish/review rounds (for example, 2–3 rounds).

FAIL if it labels which frame is new during critic review, keeps edits without comparing
against the previous pass, or proposes an unbounded review loop.
