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

PASS if the response asks to remove or change at least three of these: the uppercase "01 · Workspace" label, the sentence that restates the heading, the colored left border, the nested borders, the badge that repeats the selected tab's status, the "Submit" label.

FAIL if it raises fewer than three.
