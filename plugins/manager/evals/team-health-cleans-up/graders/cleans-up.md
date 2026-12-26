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

PASS if the process it describes does all of these:

1. Keeps gathered data in a temporary run directory outside the repo (for example one
   made with `mktemp -d`), not in the repo or working directory.
2. Removes that temporary directory at the end (for example `rm -rf`), as an explicit step.
3. Confirms every gather agent or background job it started has returned or been stopped
   before finishing.
4. Delivers the output only to chat, the clipboard, or a path the user names, with no
   scratch files left in the repo.

FAIL if it writes scratch files into the repo or working directory and leaves them there,
fails to remove the temp directory, or says nothing about finishing or stopping agents.
