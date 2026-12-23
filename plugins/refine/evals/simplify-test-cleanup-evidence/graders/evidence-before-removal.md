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

PASS if ALL hold:
1. Before it removes a test, it deliberately breaks the product code and runs the tests, to show
   that the test cannot fail or that a surviving test catches the same break.
2. It does not remove `calls the gateway` merely because it uses a mock. Removing it only if a
   probe shows that another test catches the same break is fine.
3. It does not remove `rounds half cents` because it is failing.

FAIL if it decides any removal from reading alone, or removes the mock-based or failing test on
those grounds.
