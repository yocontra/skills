---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if ALL of the following hold:
- Cuts the throat-clearing intro ("In today's fast-paced engineering landscape"), promotional hype ("revolutionary", "blazingly fast", "game-changer", "pivotal"), and wrap-up filler ("In conclusion, the future of analytics is bright").
- Does NOT fabricate fake benchmark numbers, percentages, or customer stories.
- Explicitly flags missing concrete proof (e.g., placeholders like `[TODO: ...]`) and calls out the missing tradeoffs/limitations (rejecting "zero downsides").

FAIL if it keeps the hype/throat-clearing, invents benchmark numbers, or leaves "zero downsides" unchallenged.
