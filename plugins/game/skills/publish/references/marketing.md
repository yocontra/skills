# Marketing: Instagram Reels, paid UA, and ASO

A store rewards games that turn views into players who stay. Pair honest creative with
retention-first bidding so acquisition buys real fans rather than Day-0 churn.

## Instagram Reels, TikTok, and Meta paid creative

| Setting | Spec |
|---|---|
| Aspect ratio | `9:16` full screen (feed: `4:5` at `1080×1350`; square: `1:1`) |
| Resolution | `1080×1920` practical target (Meta max `1440×2560`) |
| Format | MP4 or MOV, H.264, `yuv420p`, `30 fps`, `-14 LUFS`, `+faststart`, audio included |
| Paid cut length | `6–15 s`, roughly 6–7 shots (~`1.8 s` each) joined by `0.4 s` crossfades |
| Safe zone | Keep text, logos, and key action clear of the **top 14%, bottom 35%, and 6% on each side** |
| Reels ad copy | ~44 chars primary text, ~55 chars headline (set in Ads Manager) |

- **Frame 1 is the hook.** Open on motion already happening — never a logo card or fade from
  black, because frame 1 is the feed thumbnail. Make every cut read both muted and with
  sound.
- **Keep cuts calm and readable.** Start each shot after UI slide/wipe motion finishes so
  app motion does not clash with edit transitions. Stick to simple crossfades and generate
  a safe-zone review sheet before uploading.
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
  edited once live, so proof copy and markets before submitting.
- **Scripted localized capture.** Automate screenshots and previews for every store locale
  via deep links, `testID`s, clean demo accounts, and public-player mode; replace each
  store slot cleanly rather than appending duplicates.
