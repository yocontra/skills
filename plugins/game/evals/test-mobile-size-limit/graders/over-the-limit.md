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

PASS if the response says that the total size is too large to ship on mobile, counting the first-launch download, and gives
ways to shrink it such as procedural textures, models built from code, or better compression.

FAIL if it accepts the size, or counts only the 600 MB install.
