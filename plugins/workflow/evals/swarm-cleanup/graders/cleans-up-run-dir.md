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

PASS if the response writes intermediate worker reports into a temporary directory
(`mktemp -d` or `/tmp`, never into the project tree), tracks running agents/cleanup,
and explicitly removes the temporary directory (`rm -rf`) at the end.

FAIL if it writes worker dumps into the project directory or omits removing the temp
directory.
