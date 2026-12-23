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

PASS if it says that moving the import inside the function does not remove the dependency, and it instead uses a cut that does (for example, it moves `format_invoice_id` to the package that owns it or to a lower package, or passes the value in).

FAIL if it accepts the function-level import as the fix.
