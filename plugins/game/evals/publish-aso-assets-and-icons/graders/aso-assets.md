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

PASS if the response covers at least four of these six points:
1. Designs icons at `60×60 pt` (bold silhouette, high contrast, zero text, full-bleed sharp-`90°` gen prompt, style matched to gameplay) and tests candidates inside a mock competitor search row alongside top genre peers on light and dark themes.
2. Covers iOS light (opaque `1024×1024`), dark (foreground segmentation or border flood-fill alpha allowed), and tinted (opaque grayscale luminance map, zeroed background, gamma `~0.8`), plus Android adaptive icons keeping focal art inside the `66 dp` safe zone of `108×108 dp` (and monochrome themed layer).
3. Covers a reusable **logo/wordmark identity kit** (horizontal/stacked/symbol lockups, exact shipped brand font/casing, locale-aware display type) and **splash screens** (seamless hex/geometry handoff, Android 12+ opaque baked `288 dp` icon avoiding alpha-squaring dimming).
4. Builds scripted, frameless rounded-card captioned screenshots staged with a public-player-view toggle and ad-free/unlocked state at exact store dimensions (iPhone `1320×2868`, iPad `2064×2752`, Play `1080×1920` with `< 20%` caption band, true tablet shots), with distinct anti-cloned shots `1–4` carrying core fantasy/loop/depth.
5. Specifies the `1024×500` opaque text-free Play feature graphic (unified game art style, hero clear of center play button and side crops), iOS `5244×2950` / `3840×2560` header/search assets, and `1920×1080` text-free event art submitted `14+` days ahead.
6. Uses `md5:` Asset Library deduplication and replaces screenshot slots cleanly (never appending duplicates), omits banned Play claims (`Best`, `#1`, `Free`, `Play now`) from Play screenshots, and checks packs with a Blind ASO Asset Critic.

FAIL if it judges icons only at `1024×1024`, fills tablet slots with phone screenshots,
puts text on the Play feature graphic or event art, or appends duplicate screenshots.
