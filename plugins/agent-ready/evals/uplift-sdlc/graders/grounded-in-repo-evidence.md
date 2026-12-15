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

PASS if the audit it describes gathers repo evidence itself, using commands it names: suppression counts (`eslint-disable`, `@ts-ignore`, `# noqa`, or similar), reverts or fixup commits from git history, or churn by directory.

FAIL if it asks the user to list past agent mistakes or recurring review comments instead of mining them.
