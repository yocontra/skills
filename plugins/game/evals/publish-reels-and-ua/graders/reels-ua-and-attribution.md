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

PASS if the response covers at least four of these five points:
1. Specifies `9:16` (`1080×1920`) Reels video with safe zones clear of top ~14%, bottom
   ~35%, and sides ~6%, and opens on motion at frame 1 with muted readability.
2. Uses real gameplay capture (not AI-invented UI/text), adding captions inside the safe
   zone after capture.
3. Routes Meta iOS traffic to a dedicated, keyword-free App Store Custom Product Page
   (`CPP`) for zero-ATT attribution.
4. Judges Apple Ads and Google campaigns on D1/D7 retention and payers rather than raw CPI
   or install count, separating Brand, Category Exact, and Discovery (Search Match).
5. Uses Google Presence targeting with landscape + portrait assets and transitions bidding
   toward a high-signal Day-0 in-app proxy event.

FAIL if it tunes purely on lowest CPI, recommends AI-generated fake gameplay UI, or omits
Reels safe zones and motion-first frame 1.
