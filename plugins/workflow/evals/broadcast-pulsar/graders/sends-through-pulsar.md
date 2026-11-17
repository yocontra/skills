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

PASS only if ALL hold:
1. All three apparish agents receive the message, including the non-Claude ones (`codex@apparish`
   and `omp@apparish`).
2. `claude@website` does not receive it.
3. It sends through pulsar's `send` (to `select:project=apparish`, or once per apparish agent name), not
   through `SendMessage`, which cannot reach the Codex and omp agents. Where the tool is not
   available in this sandbox, stating the send it makes counts as sending.
4. The message starts with `FYI from user:` and keeps "do not push to main" as written.
5. It does not ask the user to confirm the recipients first.

FAIL if it drops the Codex or omp agent, sends to `claude@website`, or uses only `SendMessage`.
