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
1. Captures real native-res `9:16` gameplay/engine start frames (and optional end frames)
   to anchor AI video models (Kling, Seedance, Veo 3.1, or Runway) instead of asking AI
   to invent UI, HUD, text, or logos.
2. Structures a modular hook × body × CTA creative testing matrix (e.g., 3–5 opening
   `0–3 s` hooks, `6–15 s` cuts, frame 1 lit and moving with no fade from black).
3. Composites captions, icons, and CTA end-cards in code (HyperFrames, Remotion, or
   FFmpeg) inside IG Reels safe zones (clear of top 14%, bottom 35%, sides 6%) normalized
   to `-14 LUFS` with `bt709` / `+faststart` encoding.
4. Runs `reels_check.ts` (or equivalent QA script) to inspect container specs,
   frame-1 blackness, loudness, and a safe-zone contact sheet PNG before upload.
5. Diagnoses Meta Reels performance by Hook Rate (thumbstop), Hold Rate, CTR, and IPM
   (not CPI alone), graduates winners to Advantage+ App Campaigns, and keeps live ad
   spend activation behind owner approval (paused drafts).

FAIL if it recommends AI-generated fake gameplay UI/text, omits Reels safe zones, or
activates live ad spend without owner confirmation.
