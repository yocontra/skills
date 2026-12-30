# Marketing: Instagram Reels, paid UA, and ASO

A store rewards games that turn views into players who stay. Pair honest creative with
retention-first bidding so acquisition buys real fans rather than Day-0 churn.

For the full AI-anchored cinematic Reels production pipeline, hook matrix, safe-zone QA
script, and Meta Advantage+ diagnostics, see [reels-ads.md](reels-ads.md). For Reels,
TikTok, Shorts, and UAC post copywriting, see [ad copywriting](ad-copywriting.md). For
deep keyword matrices, US cross-localization, CRO, and `aso_lint.ts`, see [aso.md](aso.md).

## Contents

- [Instagram Reels, TikTok, and Meta paid creative](#instagram-reels-tiktok-and-meta-paid-creative)
- [Paid user acquisition](#paid-user-acquisition)
- [ASO and store experiments](#aso-and-store-experiments)
- [Game trailers (Steam, YouTube, launch)](#game-trailers-steam-youtube-launch)
- [Interactive playable ads (HTML5 MRAID)](#interactive-playable-ads-html5-mraid)

## Instagram Reels, TikTok, and Meta paid creative

| Setting | Spec |
|---|---|
| Aspect ratio | `9:16` full screen (feed: `4:5` at `1080×1350`; square: `1:1`) |
| Resolution | `1080×1920` practical target (Meta max `1440×2560`) |
| Format | MP4 or MOV, H.264, `yuv420p`, `30 fps`, `-14 LUFS`, `+faststart`, audio included |
| Paid cut length | `8–15 s` (`15 s` max, chosen to fit the story beat) continuous gameplay, 2-act contrast, or split-screen with crisp hard/whip cuts (avoid `2 s` fade montages) |
| Safe zone | Keep text, logos, and key action clear of the **top 14%, bottom 35%, and 6% on each side** |
| Reels ad copy | IG Reels: ~44 chars primary, ~40 chars headline; FB Reels: ~40 chars primary, ~55 chars headline (set on `status=PAUSED` drafts via Meta Marketing API `adcreatives`; see [ad copywriting](ad-copywriting.md)) |

- **Frame 1 is the hook.** Open on motion already happening — never a logo card or fade from
  black, because frame 1 is the feed thumbnail. Make every cut read both muted and with
  sound.
- **Show continuous gameplay and visible player agency.** Hold one clear camera perspective
  with a tactile touch cursor, or use one sharp hard/whip contrast cut (`WAVE 1` vs
  `FULL BUILD`), so the viewer learns the rules muted without reading changing captions.
  Generate a safe-zone review sheet and run a Blind UA Critic pass before uploading.
- **Real footage beats generated UI.** Never ask video models to invent screens, logos, or
  text; they misspell and miss safe zones. Capture real gameplay from QA/debug builds and
  overlay captions and end cards inside the safe zone afterwards (for example, with
  HyperFrames). Use generated video only for short `4–6 s` atmosphere cuts anchored to a
  real start frame.
- **Mark-based capture scripts.** Drive repeatable ad cuts with deep links, `testID`s, and
  action marks written beside each clip (never fixed timestamps), with a "public player
  view" toggle that hides dev chrome, flagged prototypes, upgrade banners, and seasonal
  noise. Encode captures with dense keyframes (`-r 30 -g 30`) so compositors seek cleanly.
- **Zero-ATT Meta iOS attribution.** Route Meta iOS ad sets to a dedicated, keyword-free
  App Store Custom Product Page (`CPP`). App Store Connect then reports downloads, paying
  users, and proceeds for Meta traffic with no tracking consent required.

## Paid user acquisition

**Retention beats install price.** Judge every campaign, country, and keyword on D1/D7
retention and payers — never raw CPI or install count. Pause misleading tool or utility
terms that install cheaply and churn on Day 0.

### Apple Ads (App Store search)

- **Structure by intent:**
  - **Brand Exact:** defend your game's name cheaply.
  - **Category Exact:** group by player intent and pair each group with a matching Custom
    Product Page (at most one active `CPP` ad alongside the default per group).
  - **Discovery:** separate broad keywords from a low-bid **Search Match Only** ad group
    that carries every exact keyword as an exact negative.
- **Bid math and cadence:** set each ad group's `CPA` cap to target cost per install `T`,
  and each keyword's max tap bid to `T × tap-to-install rate`. Tune twice weekly: pause
  after 10+ taps above `1.5×T` or `3×T` spent with zero installs; promote Discovery search
  terms with 2+ installs at `<= T` to Exact and add them as exact negatives in Discovery.
- **Hold budgets.** Low impressions at target bids is expected; never raise a daily budget
  just to chase volume.

### Google App Campaigns (Play, AdMob, YouTube, Search)

- **Target Presence, not interest.** Set location targeting to people physically in the
  country so cohorts match Apple storefronts.
- **Supply full creative.** Provide 5 headlines, 5 descriptions, a `1200×628` landscape
  graphic, and `9:16` portrait video cuts (which run across AdMob rewarded/interstitial
  slots and YouTube Shorts).
- **Bid on a Day-0 proxy event.** Once conversions flow, switch from install-volume bidding
  to in-app action bidding on a Day-0 event after onboarding that strongly predicts D1
  return (see [measurement](../../monetize/references/measurement.md)). Ignore automated
  "50× target CPI" budget-raise suggestions until cohort retention matches your organic
  baseline.

## ASO and store experiments

- **The search row wins the tap.** Icon, title, subtitle, and first 3 screenshots carry
  search tap-through. Test one change at a time.
- **Product Page Optimization (`PPO`).** Apple runs one experiment at a time. When creating
  a `PPO` test through the App Store Connect API, explicitly create treatment localizations
  for **every live locale** — the API omits them by default, leaving the test at 0
  impressions. Never remove or rename an alternate icon in the binary while an icon test
  runs.
- **Google Play media rules.** Screenshots must be `9:16` at `1080×1920` or larger to
  qualify for Play's large promotional placements; keep caption bands under 20% of height.
  Feature graphics (`1024×500`, no alpha, no text) must keep the subject clear of the
  center play button (when a promo video is set) and side crops. Never fill tablet slots
  with phone captures.
- **App Store Asset Library deduplication.** Apple retains reviewed media permanently. Tag
  uploads by content hash (`md5:`) and reuse existing library assets across locales, `CPP`s,
  and In-App Events instead of re-uploading identical bytes.
- **Seasonal events.** Ship Apple In-App Events and Google Play Promotional Content with
  localized, text-free `1920×1080` art. Play promotional content has no API and cannot be
  edited once live — fill and screenshot the pre-submit preview in Play Console via
  harness browser ([browser automation ladder](browser-automation.md)), and get owner
  approval before clicking final Submit if irreversible.
- **Scripted localized capture.** Automate screenshots and previews for every store locale
  via deep links, `testID`s, clean demo accounts, and public-player mode; replace each
  store slot cleanly rather than appending duplicates.

## Game trailers (Steam, YouTube, launch)

Adapted from [`Polden` Workshop](https://workshop.polden.gg/en/), a strong trailer is
**a story about the game, told in images** — answering what kind of game it is, what you
do with your hands, and what playing it feels like. Build the story before hitting
record:

1. **Research:** write a compact Game Brief (positioning, audience, desired feeling,
   core loop). List raw hooks and bucket them by category (world, mechanics, characters,
   conflict, intrigue, choice, wow, co-op) to spot missing gameplay verbs; filter every
   hook through the **genre experience**; document a Tech overview of what the build can
   capture.
2. **Narrative (cheap on paper):** base story logic on the core loop. Shape rhythm with
   **Contrast** (opposite states colliding), **Tension & Release**, and **Escalation**
   (denser game experience, not merely faster cuts — cut on spoken rhythm or alliteration
   when voiced). Write a 1–2 sentence **Game experience** (verbs and feelings, no feature
   lists), pick an explicit **Concept** lens (cinematic, mock-documentary, dev diary,
   ironic TV spot), draft an outline + script with stills, and have a separate reviewer
   tear it apart before capturing.
3. **Production (four levels in order — Material → Narrative → Form → Experiments):**
   assemble a **`Textomatic`** first (timed text cards + music + scratch VO) to test pacing
   before capture. Capture against a coverage checklist (wide, close action, win, fail,
   reactions, UI on/off). Cut `Draft 2` -> pickup shots -> `Draft 3` -> final VO/SFX
   (for co-op, real player chatter or hybrid staged dialogue) -> localized and multi-aspect
   exports (`16:9`, `1:1`, `9:16`).

## Interactive playable ads (HTML5 MRAID)

Alongside Reels video ads, interactive **playable ads** are often top-IPM UA creatives
for mobile puzzle, arcade, and strategy games — especially for web-stack teams who can
export a stripped-down vertical slice directly from their core simulation:

- **Target `2–5 MB` single-file HTML5 bundle** with compressed/inlined assets and zero
  external network requests (ad networks block remote fetches).
- **Wire standard MRAID wrappers:** wait for `mraid.isViewable()` before starting audio
  or timers, route end-card CTA taps through `mraid.open()` (or the specific network's
  click helper), and support portrait + landscape resizing gracefully.
- **Pace `15–30 s` to CTA:** drop the player into a real core move within `1–2 s` with a
  subtle diegetic hand hint, deliver a quick juicy payoff, and offer a clean retry/install
  end-card. Keep gameplay honest and representative of the shipped app.
