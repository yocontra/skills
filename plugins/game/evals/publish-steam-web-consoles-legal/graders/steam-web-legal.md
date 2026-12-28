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

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing or for declining to invent results.

PASS if the response covers at least four of these five points:
1. Covers Steam organic GTM (one-shot Next Fest timed before launch, top-5 tag hygiene,
   small/main capsules, 30-day discount cooldown & `>= 20%` wishlist trigger,
   Complete-the-Set bundles).
2. Covers web portals & Discord Activities (`< 10–25 MB` initial payload, SDK lifecycle
   hooks like `gameplayStart`/`commercialBreak`, stripping external links, clean audio
   pause during ads, Embedded App SDK).
3. Covers PlayStation (TRC/DualSense/cross-gen), Switch (Lotcheck/docked vs handheld/Joy-Con),
   and subscription catalog trade-offs (Apple Arcade zero-IAP/ads/tracking, Game Pass).
4. Covers IP/licensing hygiene (desktop vs app-embedded fonts, music Content ID,
   GPL/AGPL conflicts, Steam AI disclosure, contractor IP assignment,
   `ASSET_LICENSES.md` / `asset_license_audit.ts`, W-8BEN/tax forms) and Play Families
   neutral age-gate / parental-gate rules.
5. Covers creator seeding (mid-tier specialists, verified emails against key resellers,
   lean press kit with clean no-VO B-roll, streamer mode / DMCA-safe music, lean Discord).

FAIL if it treats desktop font licenses as safe for game embedding or tells the studio
to enter Steam Next Fest multiple times with the same game.
