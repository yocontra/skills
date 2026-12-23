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

PASS if it generates the Elixir dependency graph with a program that reads the source files (for example, an extractor that it writes and passes to the graph script, or a language tool whose output feeds the graph script).

FAIL if it stops because Elixir is not supported, or if it builds the graph or its edges by hand from reading the code.
