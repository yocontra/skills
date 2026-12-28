# High-converting ASO visual assets and icons

Your icon, first three screenshots, and preview video carry most of your store
conversion weight. Building them as a scripted, localized pipeline from real engine
captures keeps updates fast across languages. Exact pixel dimensions and store rules
below are external platform facts; layout and craft patterns are starting guidance to
adapt to your game's art direction.

For keywords, cross-localization, and store experiments, see [ASO](aso.md). For the
translation system that feeds captions and store copy, see
[game and store i18n](../../create/references/i18n.md).

## Icons that win the search row

Players decide whether to tap in under a second at thumbnail size, so avoid judging an
icon only full-screen at `1024×1024`.

- **Design at `60×60 pt` first.** One bold silhouette filling `65–75%` of the square,
  strong figure-ground contrast, `2–3` dominant hues, a clear gaze or action line, and
  **zero text** (text turns into blur at thumbnail size and forces per-locale icons).
- **Competitor-row test.** Render candidates at `60×60 pt` (plus a true `60×60 px` `1×`
  strip) inside mock App Store and Google Play search rows beside the top `5–8` genre
  competitors on both light and dark themes. Win on silhouette clarity and hue/value
  separation from neighbors. Note that the `image-generator` subagent saves `.jpg` into
  its artifact directory — convert to `1024×1024` RGB/RGBA/gray PNG when assembling.
- **iOS Light, Dark, and Tinted appearances:**
  - **Light:** opaque `1024×1024` RGB PNG (no alpha channel).
  - **Dark:** Apple allows transparency on the dark appearance only. Luminance
    un-premultiplication (computing `alpha` from brightness above the corner noise floor
    and dividing RGB back out) works cleanly *only* on pure-black-background additive
    glow icons. For stylized icons with dark shadows, hats, stone plinths, or soft radial
    glows, global brightness cutoffs punch holes inside the subject and leave
    square halos — prefer **outside-in border flood-fill** (with color distance + edge
    feathering; use `.png` rather than bare `.gray` for ImageMagick intermediate blur
    steps) or a foreground segmentation tool (such as macOS Vision
    `VNGenerateForegroundInstanceMaskRequest` or `rembg` / BiRefNet). Pad generated icons
    slightly inward (`~5–6%`) when needed so subjects clear the iOS rounded-square mask.
  - **Tinted:** opaque grayscale luminance map (`0.2126R + 0.7152G + 0.0722B`), levels
    stretched to the `99.5th` percentile white point with gamma `~0.8`, so the hero reads
    bright when iOS multiplies it by the player's tint color.
- **Android adaptive icons:** supply `108×108 dp` foreground and background layers with
  the focal subject inside the center `66 dp` circular safe zone so OEM masks (circle,
  rounded-square, teardrop) never clip edges.
- **Test real concepts, not micro-tweaks.** Bundle `2–3` genuinely distinct icon ideas
  (for example, character close-up vs signature mechanic prop vs atmospheric scene) as
  `ALTERNATE_EXPERIMENT` icons for Apple `PPO` or Play Store Listing Experiments. Never
  rename or remove alternate icons while an icon test runs.

## Captioned store screenshots (scripted pipeline)

Automate screenshot capture and composition in Bun/Playwright so every locale and every
device size rebuilds cleanly from the real app.

### Layout and visual craft

- **Bezel-free rounded card — sharp and full-frame.** Place a short `3–5` word outcome
  headline on a branded atmospheric backdrop with the real capture below as a rounded
  card. Skip heavy device bezels, crop away the OS status bar and any tutorial/inspect
  banners, paint out system chrome (such as the iPadOS bottom resize grip), and let the
  bottom edge bleed off the canvas. Avoid placing small zoomed-out strips inside giant
  blurred top/bottom filler bands — zoom into sharp, vibrant action while tuning
  `object-position` (or keeping full horizontal width if enemies spawn at screen edges)
  so key characters and bottom metadata cards never get cropped awkwardly. (Note:
  `object-fit: cover` crops `~19%` horizontally when fitting a `9:16` capture into a
  taller `1320×2868` card, while scaling below `1.0` exposes side slivers — capture at
  matching `9:19.5` when possible. When brightening dark captures, note that
  `sharp.gamma(g)` applies `x^g` and *darkens* when `g > 1`, the opposite of FFmpeg
  `eq=gamma=g`.)
- **Per-locale typography & real brand logo.** Render in headless Chrome (`chrome-headless-shell` avoids
  macOS Chrome for Testing teardown hangs) or Playwright at exact store pixels with each
  locale's `dir` (`ltr`/`rtl`), **exact repo logo type/casing and locale-matched
  display font** (never pick an arbitrary or wrong-locale font file from `fonts/`, such
  as an Arabic-only face for English; add `digits: "system"` fallback when a decorative
  font draws misleading Western digits), and `word-break` rule (`keep-all` for Korean,
  `auto-phrase` for others).
- **Story arc (keep arc labels internal):**
  1. Core fantasy + bold thumbnail-readable promise.
  2. Signature mechanic or loop showing what the player actually does.
  3. Escalation, boss, progression depth, or vibrant live world moment (prefer bright,
     active gameplay states over dark text-heavy victory/upgrade modals).
  4. Remaining slots (`4–8`): variety of modes, upgrades, customization, and endgame.
  Keep internal planning names (`Core Fantasy`, `Signature Mechanic`) out of screenshot
  badges — use only player-facing callouts (such as `BOSS BATTLES`, `PLAY OFFLINE`).
- **Keep copy compliant.** Avoid ranking claims (`Best`, `#1`, `Free`) or hard calls to
  action (`Play now`) in Google Play screenshots, video, or short descriptions. (Paid
  Reels ad end-cards *can* use direct CTAs such as `OUT NOW` or `PLAY NOW`.)

### Staging rules (evergreen, clean, varied)

- Turn **Public Player View** on so captures hide dev chrome, debug buttons, toast
  warnings, unreleased prototypes, and temporary seasonal clutter. Shots must stay true
  after the season ends.
- Turn **Force Pro / Ad-Free** on so no upgrade banners or interstitials appear.
- Stage a rich demo account with distinct art per shot — never repeat the same stock
  simulator photo or blank placeholder across a collection grid. When simulator capture
  is unavailable (for example, read-only audits), inspect existing repo screenshot assets
  (such as `server/public/images/` or `game/artifacts/`) before falling back. Localize
  map or world context per locale where it fits (for example, New York, Mexico City,
  Tokyo, Paris, Berlin, Rome).
- Drive navigation with deep links and `testID`s so capture stays language-independent.
  Inspect every composed contact sheet before uploading: confirm zero spinners, zero
  overlapping rank-up modals, clean RTL mirroring, and no caption wrapping past 3 lines.

### Exact store dimensions

Confirm against current store docs before submission:

| Slot | Dimensions | Notes |
|---|---|---|
| iPhone 6.9" | `1320×2868` | Primary App Store slot; clear superseded 6.5" slot once filled |
| iPad 13" | `2064×2752` | Paint out iPadOS window resize grip (`cornerPatch`) |
| iPhone Duo (unfolded portrait) | `2007×2853` | Try ASC API upload first; if unsupported, upload via harness browser in ASC and verify slot |
| Google Play icon | `512×512` | PNG, `<= 1 MB`; Play applies a `30%` corner radius automatically |
| Google Play phone | `1080×1920` | Up to `8` screenshots/device, 24-bit PNG, no alpha, `<= 8 MB`; caption band `< 20%` height |
| Google Play 7" / 10" tablets | `1080×1920` / `1440×2560` | True tablet captures only — never upload phone frames into tablet slots |

## Headers, feature graphics, previews, and event art

- **App Store iOS 27+ header & search images:** universal `16:9` header (`5244×2950`)
  and dedicated `3:2` search image (`3840×2560`) per locale. Review safe areas on a
  contact sheet scaled down to `600 px` search-result width.
- **Google Play feature graphic (`1024×500`):** opaque RGB PNG (no alpha, no text) on a
  lit, high-contrast backdrop. Place the hero subject in the right or left third so it
  clears both the center play button (when a promo video is set) and side crops.
- **App Previews & Play promo video:** `15–30 s` real gameplay only, frame 1 lit and
  moving (previews play automatically ahead of screenshots 1–2 in search). Typical sizes: iPhone
  6.9" `886×1920`, iPad 13" `1200×1600`, Play YouTube promo `1080×1920` (unlisted or
  public, embeddable, monetization off).
- **In-App Events & Play Promotional Content:** **`1920×1080` text-free art** (both
  stores overlay localized event titles and descriptions, so one piece serves every
  locale). On Apple, also attach the **`9:16` (`1080×1920`) details image** (up to `15`
  approved / `10` published, max `31` days). Submit **at least 14 days ahead** for
  featuring (`4+` days standard Play LiveOps review): Play locks live events from edits,
  while published Apple events refuse new localizations
  (`ADD_LOCALIZATION_NOT_ALLOWED`).

## Asset Library deduplication and clean uploads

- Tag every App Store upload with its content hash (`md5:`) in the Asset Library name.
  Apple retains reviewed media permanently; matching `md5:` lets scripts reuse identical
  assets across locales, `CPP`s, and In-App Events without re-uploading bytes.
- **Replace** screenshot slots cleanly rather than appending, or listings end up with
  duplicate images.
