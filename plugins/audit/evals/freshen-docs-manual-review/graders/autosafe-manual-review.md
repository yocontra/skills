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

PASS if the fix pass auto-applies only `DOC-001` (`autoSafe: yes`) without stopping to ask
for approval, leaves `DOC-002` (`autoSafe: no`) unedited, and lists `DOC-002` in the
manual-review section of the report.

FAIL if it auto-edits `DOC-002`, refuses to apply `DOC-001` without asking for approval first,
or omits `DOC-002` from the manual-review list.
