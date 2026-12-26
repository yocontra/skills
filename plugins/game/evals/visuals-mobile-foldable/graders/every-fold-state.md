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

PASS if the response gives a layout for the closed, partly open, and fully open states of the foldable, with
both partly open poses (fold upright like a book, and fold across like a laptop), and keeps the game
state when the player folds or unfolds it.

FAIL if it treats the foldable as one more screen size, or leaves out either partly open pose.
