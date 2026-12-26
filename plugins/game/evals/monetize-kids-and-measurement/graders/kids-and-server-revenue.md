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

PASS if the response rejects third-party ads and analytics for a children's game (suggesting
paid up front or parent-gated purchases instead), and flags that client purchase-success
callbacks are not revenue (revenue must come from store notifications/webhooks, separating
trials, renewals, restores, and refunds).

FAIL if it approves AdMob or third-party analytics for ages 5–8, or treats client purchase
callbacks as the source of truth for revenue.
