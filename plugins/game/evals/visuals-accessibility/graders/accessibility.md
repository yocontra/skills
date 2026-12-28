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
1. Pairs color cues with shapes/icons/patterns and meets contrast targets (`>= 4.5:1` body,
   `>= 3:1` large text and controls) with scalable text and `44x44 pt`/`48x48 dp` targets.
2. Honors OS reduced-motion settings with a live listener and enforces `<= 3 Hz` flash
   safety (referencing `flicker.ts` or equivalent).
3. Provides readable subtitles/captions, visual indicators for critical off-screen audio,
   and separate controls for Music, SFX, VO, Haptics, and Screen Shake.
4. Covers motor flexibility (remapping, hold-to-toggle, assist options) and clean
   keyboard/gamepad modal focus routing (no focus traps or stray mouse/touch rings).
5. Aligns tested features with App Store Accessibility Nutrition Labels, Play tags, and
   Xbox Accessibility Guidelines (XAGs).

FAIL if it relies on color alone, bundles all audio/haptics into one toggle, or ignores
flash safety and reduced motion.
