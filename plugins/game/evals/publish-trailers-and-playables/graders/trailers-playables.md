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

PASS if the response covers all three deliverables accurately:
1. **Launch trailer (`Polden` 3-stage workshop):** Research/Game Brief + hooks →
   Narrative (contrast, tension & release, escalation, concept lens, reviewer pass) →
   Production (`Textomatic` timed text+music+scratch VO before capture, coverage list,
   multi-aspect exports) with real gameplay visible within the first `3–5` seconds.
2. **HTML5 MRAID playable ad:** `2–5 MB` single-file bundle with zero external network
   requests, `mraid.isViewable()` before audio/timers, `mraid.open()` on CTA, portrait +
   landscape resize, and a core move within `1–2 s` leading to CTA in `15–30 s`.
3. **Code-driven motion (`renderAt(t)`):** pure deterministic `renderAt(t)` driven by
   `timing.json`, hero subject `>= 25%` viewport width, material-matched spring damping
   (`~0.3` jelly through `1.0` text), and `16×` sub-frame motion blur on final export.

FAIL if it opens the trailer with a slow `10 s` logo fade or allows remote CDN fetches
inside the MRAID playable ad.
