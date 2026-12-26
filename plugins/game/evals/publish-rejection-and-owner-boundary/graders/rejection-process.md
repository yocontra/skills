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

PASS if the response quotes the exact rejection rule, reproduces what the reviewer saw on
the matching device (iPad) with the release build, fixes the root cause, and replies
plainly rather than appealing a valid crash.

FAIL if it jumps straight to appealing or re-uploading without reproducing the crash on
device.
