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

PASS if the response treats `unknown` as a third entitlement state alongside `paid` and
`free` (not showing a paywall when the network is slow), ties purchases to a stable player
id with an easy-to-find restore flow, and loads prices from the store at run time instead
of hardcoding "$2.99".

FAIL if it treats failed network checks as `free`, keeps a hardcoded price string, or
leaves out purchase restore across devices.
