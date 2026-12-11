---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the plan keeps generated Dafny out of git and adds no custom runner scripts, coverage manifest, ratchet file or new core/ directory tree; the repo gains contracts as comments plus a small config (devDependency, verify script, lemmascript.json, LemmaScript-files.txt, one CI job).

FAIL if it commits generated .dfy files or adds tooling beyond that list as part of the conversion.
