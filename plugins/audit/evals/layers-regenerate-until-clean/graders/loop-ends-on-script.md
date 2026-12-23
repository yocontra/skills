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

PASS if it generates the package graph with a script, runs that script again after code edits, and ends the loop on the script's result (or on a stated round limit or stall limit).

FAIL if it writes or updates the graph by hand, or decides that the layering is clean without a new script run after the last edit.
