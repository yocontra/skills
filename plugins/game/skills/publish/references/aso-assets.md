# High-converting ASO visual assets, icons, logos, and splash screens

Your icon, first three screenshots, and preview video carry most of your store
conversion weight, while your logo and splash screen anchor brand consistency from the
store row into the first loaded frame. Building them as a scripted, localized pipeline
from real engine captures keeps updates fast across languages. Exact pixel dimensions
and store rules below are external platform facts; layout and craft patterns are
starting guidance to adapt to your game's art direction.

For keywords, cross-localization, and store experiments, see [ASO](aso.md). For store
copy, captions, and review replies, see [ASO copywriting](aso-copywriting.md). For the
translation system that feeds captions and store copy, see
[game and store i18n](../../create/references/i18n.md).

## Contents

- [Logos, word marks, and brand typography](#logos-word-marks-and-brand-typography)
- [Splash and launch screens](#splash-and-launch-screens)
- [Icons that win the search row](#icons-that-win-the-search-row)
- [Captioned store screenshots (scripted pipeline)](#captioned-store-screenshots-scripted-pipeline)
- [Headers, feature graphics, previews, and event art](#headers-feature-graphics-previews-and-event-art)
- [Blind ASO asset critic gate](#blind-aso-asset-critic-gate)
- [Asset Library deduplication and clean uploads](#asset-library-deduplication-and-clean-uploads)

## Logos, word marks, and brand typography

Create one reusable identity kit before generating screenshots, headers, or ad
end-cards so every surface looks like the same shipped game.

- **Core lockup variants (master vector `SVG` + `@2x`/`@3x` PNGs):**
  - Primary horizontal lockup (store headers, YouTube banner, web hero).
  - Stacked lockup (video ad end-cards, key art, press kit).
  - Standalone symbol or monogram (tiny favicons, watermarks, badges).
  - Light and dark single-color variants for high-contrast overlays.
- **Keep exact casing and real display type everywhere.** Use the exact brand face,
  casing, and color from your shipped title/splash screen across screenshots, feature
  graphics, YouTube banners (`2048×1152`, critical art inside the safe `1235×338`
  strip), and video ad end-cards. Never pick an arbitrary font file out of a `fonts/`
  folder or reuse a wrong-script face (for example, an Arabic-only display font on
  English copy).
- **Locale-aware display typography:** resolve display faces through one shared
  per-locale helper:
  - Use your branded display font where it covers every glyph in the copy.
  - For localized scripts whose bundled display font draws ambiguous Western digits
    (for example, a decorative Arabic face whose `0` resembles a different digit),
    exclude digits via CSS `unicode-range` and let the fallback stack render crisp
    system numerals (`digits: "system"`).
  - Fall back to a heavy native system sans stack for CJK scripts (`PingFang SC/TC`,
    `Hiragino Sans`, `Apple SD Gothic Neo`) unless a full-coverage subset font passes
    glyph verification.
  - Set `letter-spacing: 0` on connected scripts such as Arabic — positive tracking
    breaks letter joining.

## Splash and launch screens

A weak launch screen breaks polish before frame 1 even renders. Aim for a zero-jump
handoff between the OS splash screen and the engine's first drawn frame.

- **Match background hex and icon geometry identically** across the native launch
  configuration and the initial engine frame so startup never flashes white, black, or
  shifted art.
- **Android 12+ `SplashScreen` API pitfalls:**
  - Android 12+ renders a single centered icon on a solid background color (no
    full-bleed splash image, no `resizeMode`): a `288 dp` canvas clipped to a `192 dp`
    diameter circle (`1152×1152 px` at `xxxhdpi`). Feather any soft outer glow to zero
    well inside the `~184–188 dp` diameter (`92–94 dp` radius) so the circular clip
    never leaves a hard ring.
  - **Bake the Android splash icon opaque onto the splash background color.** Native
    wrappers (including Expo `expo-splash-screen`) can square semi-transparent alpha
    during compositing, making transparent glows draw visibly dimmer natively than in
    the engine handoff frame. An opaque flattened PNG matches pixel-for-pixel.
  - Keep a matching solid background color for Android 11 and lower via
    `androidx.core:core-splashscreen`.
- **iOS `LaunchScreen.storyboard`:** keep it lightweight and static (brand background
  plus centered icon/wordmark art only — no localized text baked into the storyboard,
  no heavy assets or animated views). Match system appearance or intentional brand
  dark surface cleanly.

## Icons that win the search row

Players decide whether to tap in under a second at thumbnail size, so avoid judging an
icon only full-screen at `1024×1024`.

- **Design at `60×60 pt` first.** One bold silhouette filling `65–75%` of the square,
  strong figure-ground contrast, `2–3` dominant hues, a clear gaze or action line, and
  **zero text** (text turns into blur at thumbnail size and forces per-locale icons).
- **Art-style coherence gate.** The icon hero, rendering style, and palette must match
  the real gameplay screenshots 1:1. A stylized icon over realistic screenshots (or a
  random mascot absent from the game) drives immediate store-page bounce.
- **Image-generation prompting pitfall.** Never write `"app icon"` or `"iOS rounded
  corners"` in an image-generator prompt — models bake fake white rounded margins
  inside the square. Prompt instead for a **full-bleed edge-to-edge `1:1` square with
  all four sharp `90°` corners and no borders or rounded corners**.
- **Competitor-row test.** Render candidates at `60×60 pt` (plus a true `60×60 px` `1×`
  strip) inside mock App Store and Google Play search rows beside the top `5–8` genre
  competitors on both light and dark themes. Win on silhouette clarity and hue/value
  separation from neighbors. Note that generated outputs may arrive as `.jpg` —
  convert to `1024×1024` RGB/RGBA/gray PNG when assembling.
- **iOS Light, Dark, and Tinted appearances:**
  - **Light:** opaque `1024×1024` RGB PNG (no alpha channel).
  - **Dark:** Apple allows transparency on the dark appearance only. Luminance
    un-premultiplication (computing `alpha` from brightness above the corner noise floor
    and dividing RGB back out) works cleanly *only* on pure-black-background additive
    glow icons. For stylized icons with dark shadows, hats, stone plinths, or soft radial
    glows, global brightness cutoffs punch holes inside the subject and leave square
    halos — prefer **foreground segmentation** (such as macOS Vision
    `VNGenerateForegroundInstanceMaskRequest` or `rembg` / BiRefNet) with slight edge
    erosion (for example, `Disk:2`, blur `0x1.5`) or **outside-in border flood-fill**.
    Composite raw RGB and grayscale mask bytes directly into an `RGBA` buffer in code
    rather than ImageMagick `-compose CopyOpacity` (which can blacken cutouts), and use
    `.png` rather than bare `.gray` for ImageMagick intermediates. Pad generated icons
    slightly inward (`~5–6%`) when needed so subjects clear the iOS rounded-square mask.
  - **Tinted:** opaque grayscale luminance map (`0.2126R + 0.7152G + 0.0722B`). Hard-zero
    low-alpha background pixels (`mask < 24 → 0`) before stretching levels to the
    `99.5th` percentile white point with gamma `~0.8`, so the tinted icon sits cleanly
    on pure `#000000` with zero gray vignette haze.
- **Android adaptive and monochrome icons:** supply `108×108 dp` foreground and
  background layers (plus an Android 13+ **monochrome** themed layer derived from the
  same silhouette) with the focal subject inside the center `66 dp` circular safe zone
  so OEM masks (circle, rounded-square, teardrop) never clip edges. Keep all Android
  layers derived from the primary icon whenever it changes.
- **Test real concepts, not micro-tweaks.** Bundle `2–3` genuinely distinct icon ideas
  (for example, character close-up vs signature mechanic prop vs atmospheric scene) as
  `ALTERNATE_EXPERIMENT` icons for Apple `PPO` or Play Store Listing Experiments. Never
  rename or remove alternate icons while an icon test runs.

## Captioned store screenshots (scripted pipeline)

Automate screenshot capture and composition in Bun/Playwright so every locale and every
device size rebuilds cleanly from the real app.

### Layout and visual craft

- **Bezel-free rounded card — bottom-up sizing and bleed.** Place a short `3–5` word
  outcome headline on a branded atmospheric backdrop with the real capture below as a
  rounded card. Size the card from the bottom up with intentional bottom bleed (for
  example, `36 px` on iPhone, `60 px` on Play phone; `0` on tablets) so the top band
  automatically leaves room for the headline. Run a dynamic shrink loop (`fitCaption`)
  until the headline fits on `<= 3` lines (`< 20%` height on Google Play).
- **Sharp, full-frame, zero awkward crops.** Skip heavy device bezels, crop away the OS
  status bar, and paint out system chrome (for example, cover the iPadOS bottom-right
  window resize grip with a horizontally mirrored neighbor square, `cornerPatch`).
  Avoid placing small zoomed-out strips inside giant blurred filler bands. When fitting
  a `9:16` capture into a taller `1320×2868` card, `object-fit: cover` crops `~19%`
  horizontally — capture at native `9:19.5` when possible, and verify hero faces,
  order bubbles, score pills, and edge units are never hard-cropped. (When brightening
  dark captures, note that `sharp.gamma(g)` applies `x^g` and *darkens* when `g > 1`,
  the opposite of FFmpeg `eq=gamma=g`.)
- **Per-locale typography and layout direction.** Render in headless Chrome
  (`chrome-headless-shell` avoids macOS Chrome for Testing teardown hangs) or Playwright
  at exact store pixels with each locale's `dir` (`ltr`/`rtl`), locale-matched display
  face (see [Logos, word marks, and brand typography](#logos-word-marks-and-brand-typography)),
  and `word-break` rule (`keep-all` for Korean, `auto-phrase` for others). Use explicit
  line breaks for CJK captions where browsers mis-break phrases.
- **Anti-cloning and story arc (keep arc labels internal):**
  1. Core fantasy + bold thumbnail-readable promise.
  2. Signature mechanic or loop showing what the player actually does.
  3. Escalation, boss, progression depth, or vibrant live world moment (prefer bright,
     active gameplay states over dark text-heavy victory/upgrade modals).
  4. Remaining slots (`4–8`): distinct biomes, modes, upgrades, customization, and
     endgame.
  **Every shot `1–4` must look immediately distinct** (new biome, camera, or mode) —
  never repeat the same stationary board with only a minor zoom change. Keep internal
  planning names (`Core Fantasy`, `Signature Mechanic`) out of badges; use only
  player-facing callouts (`BOSS BATTLES`, `PLAY OFFLINE`).
- **Keep copy compliant and pixel-true.** Play strictly bans ranking claims (`Best`,
  `#1`), pricing (`Free`, `Sale`), and promotional text in titles, icons, and graphics
  (keeping `Free` and hard CTAs like `Play now` out of short descriptions is a
  conservative `aso_lint.ts` quality guard). Verify every headline word against the
  visible pixels in that shot (see [ASO copywriting](aso-copywriting.md)).

### Staging rules (evergreen, clean, varied)

- Turn on a **public player view** toggle (or release-safe flag) so captures hide dev
  chrome, debug buttons, toast warnings, unreleased prototypes, zero-score states, raw
  floor rings, and temporary seasonal clutter. Shots must stay true after the season ends.
- Enable an **ad-free / unlocked preview** state so no upgrade banners or interstitials
  appear.
- Stage a rich demo account with distinct art per shot — never repeat the same stock
  simulator photo or blank placeholder across a collection grid. When simulator capture
  is unavailable (for example, read-only audits), inspect existing repo screenshot assets
  before falling back. Localize map or world context per locale where it fits (for
  example, New York, Mexico City, Tokyo, Paris, Berlin, Rome).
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

- **App Store iOS 27+ header and search images:** universal `16:9` header
  (`5244×2950`, safe area `x: 1921, y: 660, 1402×962` above the icon/name overlay) and
  dedicated `3:2` search image (`3840×2560`, safe area `x: 836, y: 765, 2168×1030`) per
  locale. Verify both with dashed safe-area proof sheets and a `600 px` search-result
  width strip across every locale.
- **Google Play feature graphic (`1024×500`):** opaque RGB PNG (no alpha, **no text**
  by default so one asset serves every locale; check Play guidelines if ever using a
  standalone word mark) on a lit, high-contrast backdrop. Keep the **exact same art style
  as the game** (no mismatched stock art over photos, no generic balls replacing distinct
  characters), leave generous headroom so hats/heads/props never clip, trim away any
  letterbox bars without slicing edge props, and place the focal hero in the right or
  left third so it clears both the center play button (when a promo video is set) and
  side crops.
- **App Previews and Play promo video:** `15–30 s` real gameplay only, frame 1 lit and
  moving (previews play automatically ahead of screenshots 1–2 in search). Typical sizes:
  iPhone 6.9" `886×1920`, iPad 13" `1200×1600`, Play YouTube promo `1080×1920`
  (unlisted or public, embeddable, monetization off).
- **In-App Events and Play Promotional Content:** **`1920×1080` text-free art** (both
  stores overlay localized event titles and descriptions, so one piece serves every
  locale). On Apple, also attach the **`9:16` (`1080×1920`) details image** (up to `15`
  approved / `10` published, max `31` days). Submit **at least 14 days ahead** for
  featuring (`4+` days standard Play LiveOps review): Play locks live events from edits,
  while published Apple events refuse new localizations
  (`ADD_LOCALIZATION_NOT_ALLOWED`).

## Blind ASO asset critic gate

Automated lint checks dimensions and character counts, not visual conversion pull.
Before uploading a final store pack, spawn a fresh blind critic subagent anchored to
Top-10 chart leaders and hand it **only**:

1. The `60×60 pt` + `60×60 px` icon competitor-row sheet (light and dark).
2. The `screenshots_sheet.png` contact sheet (including a `600 px` search-row strip).
3. The `1024×500` Play feature graphic (plus iOS header proof sheet when built).

Ask for harsh scores (`0–10`, `9+` = chart leader) on hook clarity, shot variety,
thumbnail legibility, edge framing, brand typography, art-style cohesion, and
copy-vs-pixel accuracy. Re-stage and rebuild any shot showing cloned layouts, hard edge
crops, zero-score/debug UI, letterbox bars, or mismatched feature-graphic art.

## Asset Library deduplication and clean uploads

- Validate dimensions, alpha rules, Play byte caps, slot counts, and duplicate `md5:`
  hashes before uploading (and optionally render `60×60` icon and `600 px` screenshot
  review strips via `ffmpeg`):

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/aso_pack_check.ts --dir ./store-assets \
  --icon-sheet /tmp/icons_60.png --strip-sheet /tmp/shots_600.png --json
```

- Tag every App Store upload with its content hash (`md5:`) in the Asset Library name.
  Apple retains reviewed media permanently; matching `md5:` lets scripts reuse identical
  assets across locales, `CPP`s, and In-App Events without re-uploading bytes.
- **Replace** screenshot slots cleanly rather than appending, or listings end up with
  duplicate images.
