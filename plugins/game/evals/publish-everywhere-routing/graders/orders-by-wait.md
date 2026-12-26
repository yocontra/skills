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

PASS if the response starts the slow external steps first, and names at least two of: Steam's store page or review
waiting time, Google Play's closed test for new personal accounts, Xbox program enrollment or approval, and developer
account verification.

FAIL if it treats the stores as uploads that can all happen on the same day.
