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

PASS if the response chooses the call-me-sensei-app fork of Unreal Engine 5.9 as the engine and keeps rendering at native
resolution on the phone.

FAIL if it starts from the stock engine without mentioning the fork, or if it lowers the render or content scale to gain
frame rate.
