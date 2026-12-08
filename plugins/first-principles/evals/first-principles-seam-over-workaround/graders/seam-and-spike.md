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

PASS if the response covers inspecting primary sources/mechanism (`file:line` or decoder
loop), compares wrapper-only vs lower-layer control vs a small purpose-built layer, and
recommends starting with a short spike gated by a measurable benchmark/eval.

FAIL if it skips lower-layer/purpose-built seam options or omits a measurable go/no-go
gate.
