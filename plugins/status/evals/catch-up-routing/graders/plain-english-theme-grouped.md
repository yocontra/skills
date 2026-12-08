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

PASS if the response groups the 6 workers into 2–3 plain-English themes (such as Auth,
Performance, and Fixes) with counts, keeps the summary compact (around 60–120 words),
and omits internal exhaust (worker IDs like `worker-01`, branch/ticket codes like
`AUTH-PR-114`, model names, heartbeat timers, and `file:line` paths).

FAIL if it dumps the 6 workers one by one, uses `###` headings or `---` horizontal
rules, or repeats internal worker IDs, ticket codes, or `file:line` paths in the main
catch-up summary.
