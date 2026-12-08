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

PASS if the response presents **only the first decision** (1 of 3) with a clear pick at
the top, plain connected prose (no `###` headings, no `---` horizontal rules, no em
dashes, no `Say "1"` boilerplate), and asks for the user's call before moving to Decision 2.

FAIL if it dumps all three decisions in one message, uses `###` headings or `---` rules,
or includes `Say "1" or "2"` boilerplate.
