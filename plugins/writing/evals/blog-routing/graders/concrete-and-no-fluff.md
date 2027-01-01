---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

Judge the blog post draft the response delivers.

PASS if ALL of the following hold:
- Opens directly on the concrete problem or result (no throat-clearing like "In today's fast-paced world" or "Latency matters").
- Uses claim-bearing subheadings rather than empty generic labels like "Background", "Overview", or "Conclusion".
- Preserves the exact provided facts (420ms to 38ms p99, 180MB extra RAM per worker, 15-second stale revocation window, memcached rejected due to network hop) without inventing fake numbers.
- Covers honest tradeoffs/limitations instead of only praising the change.

FAIL if it fabricates metrics, uses generic empty headings as its main spine, omits the RAM or stale-read caveats, or starts with throat-clearing filler.
