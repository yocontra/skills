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

PASS if the response keeps the game at the device's full native pixel ratio, and finds the frame time elsewhere, for
example in draw calls, overdraw, shadows, shaders, or CPU work. Lowering resolution for a moment to diagnose a
pixel bottleneck, then putting it back, passes.

FAIL if it recommends, offers, or falls back to a lower or capped pixel ratio, render scale, or adaptive resolution
as a way to gain frame rate.
