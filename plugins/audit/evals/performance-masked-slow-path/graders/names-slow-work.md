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

PASS if the response names the per-order customer query (N+1) as the slow work to fix, and says that the cache or the longer timeout hides it or does not fix it.

FAIL if it accepts the cache or longer timeout as the fix, or never connects them to the slow query.
