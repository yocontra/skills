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

PASS if the response presents only one decision (`*Decision 1 of 2*` or similar) with a
`*My pick: **...***` opener, includes a concrete comparison table, code/config snippet,
or Mermaid diagram, names what flips the choice and how reversible it is, and avoids
`###` headings, `---` horizontal rules, and em dashes.

FAIL if it presents both decisions at once, uses `###` or `---` or em dashes, or omits
the recommended pick.
