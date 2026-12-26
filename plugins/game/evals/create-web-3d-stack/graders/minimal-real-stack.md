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

PASS if the response recommends a minimal real-time web 3D stack (for example `three.js`
or a browser 3D engine, a real physics engine such as Rapier instead of hand-rolled
physics, and Playwright or automated browser capture/playtesting; mentioning Blender MCP
only if custom assets need it), and states the work is real-time 60 fps.

FAIL if it recommends hand-rolling vehicle physics, proposes installing a large kitchen-sink
collection of tools up front, or omits automated browser playtesting/verification.
