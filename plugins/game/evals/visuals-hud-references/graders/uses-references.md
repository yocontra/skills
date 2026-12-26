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

PASS if the response looks up, or plans to look up, reference game screens in the OpenGame Game UI Database
(also called opengame-gui) before or while it designs, or says the database is
unavailable and works from named games, and gives a HUD design.

FAIL if it designs the HUD with no reference lookup, or gives no design.
