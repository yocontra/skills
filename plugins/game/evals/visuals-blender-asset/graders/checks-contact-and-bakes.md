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

PASS if the response checks in code that parts touch what holds them, and deals with materials that do not export, by
baking them to textures or by rebuilding them in Unity.

FAIL if it relies only on looking at renders for the floating parts, or has no answer for the lost materials.
