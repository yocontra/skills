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
1. Covers D2C web-shop trade-offs (MoR ~5–10% vs 30% store fee vs 15% Small Business
   breakeven, regional steering compliance checks, mandatory account-identity linking,
   reconciling web net proceeds into cohort `Net LTV`).
2. Covers cross-platform wallet isolation (partitioning paid virtual currency per
   platform wallet while syncing durable items/cosmetics/passes across accounts) and
   PC/console catalog options (Early Access, OST/Artbook DLC, Season Passes).
3. Covers economy/payment fraud defense (atomic idempotency/double-spend locks,
   server receipt validation, async leaderboard checks, 3DS/velocity checks for D2C
   chargebacks).
4. Covers interactive HTML5 MRAID playable ads (`2–5 MB` single-file, zero external
   requests, `mraid.open()`, 15–30 s pacing).
5. Covers rewarded-ad economy calibration (payout tuned for `40–60%` opt-in without
   inflating currency) and banner/MREC/App Open trade-offs.

FAIL if it pools platform-purchased virtual currency blindly across Switch/PS/iOS/PC
or assumes guest-only installs can reliably receive web-shop purchases.
