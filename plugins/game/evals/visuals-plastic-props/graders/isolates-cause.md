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

PASS if the response separates possible causes by looking at shape and surface apart, for example with a flat gray
or untextured view, a roughness or normal buffer, or a raking side light, before or while it picks the fix.

FAIL if it only lists material tweaks with no step that finds which layer is at fault.
