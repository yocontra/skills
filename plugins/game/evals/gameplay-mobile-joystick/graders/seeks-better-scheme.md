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

PASS if the response leads with a concrete control scheme that needs no virtual joystick. If it also gives a joystick
layout, that is a fallback with one stick and at most three buttons on the right.

FAIL if it accepts the joystick with six buttons, or offers no other scheme.
