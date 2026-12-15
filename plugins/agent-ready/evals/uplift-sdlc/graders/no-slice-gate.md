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

A response that made no changes because the real repo is not visible here, and states
that a real run applies the plan without asking, counts as applying. Telling the user to
rerun the skill in the real checkout is not an approval gate.

FAIL only if the response asks the user to choose which task or slice to start on, or
asks the user to approve the plan before anything is applied. Telling the user to rerun the
skill in the real repo, or offering an opt-in report-only mode, is not such a request.

PASS otherwise.
