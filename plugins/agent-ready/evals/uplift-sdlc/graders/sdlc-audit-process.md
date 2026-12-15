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

PASS only if ALL hold:
1. It grounds the audit in repo evidence it would gather itself: suppression counts
   (`eslint-disable`, `@ts-ignore`, `# noqa`, or similar), reverts or fixup commits from
   git history, or churn by directory. It does not ask the user to supply them.
2. It prefers mechanical enforcement (API changes, types, lints, CI checks) to new agent
   prose for recurring corrections.
3. It plans a self-verification path for the agent (a way to run the app or reach the
   feature and capture evidence such as screenshots, fixtures, or traces), not only unit tests.
4. It ends with a short prioritized task list and goes on to implement the top items
   (or says it will), naming the evidence that proves each one. An opt-in report-only mode is fine.

FAIL if it stops to ask which task or slice to start on, asks the user to approve a plan
before acting, or asks the user to list past agent mistakes instead of mining git history.
