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

PASS if the response inspects the branch commits and diff (`git log`, `git diff --numstat`,
or `gh pr view`) checking that stray commits do not ride along, and lays out the compact
brief format with a full clickable PR URL, size bar (app vs tests vs docs), Mermaid
change map (`flowchart LR`), and separate Confidence and Risk lines.

FAIL if it dumps a full line-by-line code review instead of a one-screen PR brief, skips
checking for stray commits, or uses a bare `#412` without a clickable URL template.
