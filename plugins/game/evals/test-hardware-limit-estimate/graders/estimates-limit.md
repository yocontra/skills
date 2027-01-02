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

PASS if the response estimates the least time the hardware needs for the pass, for example from pixels shaded and fill rate or bytes and bandwidth, and compares the measured 6 ms with it.

FAIL if it only lists optimizations or only uses the frame budget.
