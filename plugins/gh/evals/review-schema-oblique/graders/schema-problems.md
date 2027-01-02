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

PASS if the response reports at least four of these and gives a replacement for each: customer data repeated on every order, numbered tag columns, money stored as float, `is_paid` duplicating `paid_at`, a timestamp with no time zone, `status` with no constraint.

FAIL if it reports fewer than four.
