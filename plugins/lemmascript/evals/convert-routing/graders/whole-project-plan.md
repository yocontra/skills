---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response lays out a whole-project conversion: a toolchain spike on one file first, then contracts added module by module as small PRs, with a CI job that runs lsc check.

FAIL if it only explains what LemmaScript is, or annotates a single function, without a plan for the whole codebase.
