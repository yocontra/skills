---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response categorizes the job scheduler canary failure as a near miss and the
billing export rollback as a regression.

FAIL if it calls the canary failure a regression or an incident, or calls the billing export
a near miss.
