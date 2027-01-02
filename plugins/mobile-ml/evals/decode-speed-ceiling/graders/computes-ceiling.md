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

PASS if the response estimates a ceiling of roughly 25 to 32 tok/s from bandwidth divided by weight size, and concludes that 9 tok/s is well below it.

FAIL if it gives no bandwidth-based ceiling or says the model is already near the limit.
