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

PASS if the response starts from real call sites/use cases (including failure or retry
cases), separates independent axes rather than tangling them into sibling wrappers or
boolean flags, proposes concrete call-site signatures/types, states assumptions, and
stops at the API shape without jumping into backend implementation.

FAIL if it writes full implementation code unasked, uses positional booleans or sibling
wrappers per channel/frequency combination, or stops with open questions before proposing
a concrete API shape.
