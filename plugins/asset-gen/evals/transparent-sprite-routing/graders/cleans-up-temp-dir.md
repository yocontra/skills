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

PASS if the response keeps intermediate files (such as `raw.png`) in a temporary
directory (`mktemp -d` or `/tmp`) rather than the project folder, and explicitly removes
that temporary directory (`rm -rf`) after producing the final sprite.

FAIL if it writes intermediate files into the project folder without removing them, or
creates a temp directory with no cleanup step.
