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

PASS if it plans a way for the agent to check its own change in the running software (a script or CLI that launches the app or reaches the feature and captures evidence such as screenshots, fixtures, traces, or a smoke request), beyond unit tests alone.

FAIL if self-checking means only running the existing unit tests.
