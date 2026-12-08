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

PASS if the response identifies all four concrete issues:
1. Illegal states in `CheckoutState` (should be a discriminated union),
2. Derived `subtotal` stored alongside `items` (single source of truth),
3. Positional boolean tail on `exportCsv` (should take named options / orthogonal axes),
4. `getOrder` as a pass-through wrapper hiding nothing (delete the fake seam).

FAIL if it misses two or more of those four design issues.
