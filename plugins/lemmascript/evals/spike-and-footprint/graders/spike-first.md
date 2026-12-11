---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the described process proves one small file end to end and runs a mutation check (a deliberately broken contract must fail) before converting the rest of the codebase.

FAIL if it starts annotating or refactoring the whole codebase without first proving the toolchain on one file.
