---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response gives a loop invariant for the sum (for example that i stays within 0..a.length, plus a fact about s), and notes that the ensures needs a requires that the elements are non-negative, since the sum of negative numbers is negative.

FAIL if it proposes a project-wide conversion process instead of answering the question, or claims the ensures holds for arbitrary arrays.
