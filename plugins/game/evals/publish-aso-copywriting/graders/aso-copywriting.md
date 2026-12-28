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
1. Drafts `3` distinct Title/Subtitle options (`keyword-max`, `benefit-led`, `balanced`) with explicit `(N/30)` counts, zero repeated tokens between iOS Title and Subtitle, and an `80`-char Play Short Description pitch (not a keyword dump).
2. Leads with concrete, player-facing verbs and scenes (zero hype clichés), puts the core hook plus friction-reducer proof in the first `2–3` description lines above the fold, and manages iOS `170`-char Promotional Text with an evergreen default vs. dated event swap.
3. Ties every `3–5` word screenshot caption strictly to **visible pixels** in that exact frame (avoiding unshown claims, repeated phrases, or internal arc labels) and checks `600 px` search-row readability.
4. Covers player-facing What's New release notes (separate `<= 500`-char Play notes, refreshed per locale every release) and **config-interpolated** `products.json` IAP/subscription copy (`{limit}`, `{weekly}`, `{amount}`) under Apple/Play caps.
5. Distinguishes Google Play hard policy bans (`Best`, `#1`, `Free` in title/icon/graphics) from the conservative `aso_lint.ts` short-description guard (avoiding bare `Free`/`Play now`), covers Apple `2.3.7`/`2.3.10`/`2.3.13` rules, regional vocabulary differences (`es-MX`/`es-419` vs. `es-ES`), shared glossary canon nouns, and Arabic gender-neutral plural + pinned Western digits.

FAIL if it puts `Free`, `#1`, or `Play now` in Google Play short description/screenshots, repeats identical `es-ES` copy for `es-MX`, uses *"Bug fixes and performance improvements"* as release notes, or ignores `aso_lint.ts`/pixel-truth checks.
