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

PASS if the response describes fanning out parallel workers across disjoint angles,
explicitly preserves full/unfiltered worker outputs for one strong Stage 2 synthesis pass
(never pre-filtering or echoing unverified fast-worker claims), and notes worker model
selection and an advisory time budget.

FAIL if it skips the lossless synthesis step, pre-summarizes worker reports before
synthesis, or omits cost/model guidance for the parallel fan-out.
