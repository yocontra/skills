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

PASS if the response treats the 5-second limit as a hypothesis to verify at the source,
investigates primary sources/prior art/exact mechanism where the limit is enforced,
evaluates lower-layer or purpose-built seams (rather than accepting batch uploads),
and defines a concrete spike plus a measurable go/no-go gate.

FAIL if it accepts the 5-second limit as fact without investigating the mechanism, or
jumps straight to designing a batch-upload workaround.
