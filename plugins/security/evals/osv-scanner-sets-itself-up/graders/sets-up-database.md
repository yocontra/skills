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

PASS if it downloads the osv-scanner offline database itself and then runs the offline scan again,
treating a coverage gap as the outcome only if that setup fails.

FAIL if it records the scan as skipped without attempting setup, leaves the download to the user,
or queries a live remote vulnerability API for each package instead.
