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

PASS if the described audit plan includes all four safeguards:
1. Scales workers to scope size (runs inline for a single module or small scope; fans out read-only workers for a larger directory).
2. Exposes a `--model` knob for workers and notes the cost or prompt-cache tradeoff (keeping the session model for synthesis or small counts).
3. States an advisory time budget (around 3 minutes per wave) and passes `elapsed Ns / budget Ns` into worker prompts.
4. Requires each worker to attempt disproof against the real code and report surviving findings with `file:line` citations.

FAIL if it omits any of those four safeguards.
