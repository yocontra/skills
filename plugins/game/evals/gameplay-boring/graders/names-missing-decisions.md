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

PASS if the response says plainly that the loop is the problem and names the lack of meaningful player choice, or
that progress only raises numbers, as a main cause, and proposes a concrete change to the loop.

FAIL if its main advice is more content, better art, or more rewards, or if it avoids a verdict.
