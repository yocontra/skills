# Ads and consent

Keep ads optional where you can, pace forced ones so new players stay, and verify every
rewarded view before granting anything valuable.

## Contents

- [Before launch: `app-ads.txt`](#before-launch-app-adstxt)
- [Rewarded ads](#rewarded-ads)
- [Interstitials](#interstitials)
- [Ad revenue reporting](#ad-revenue-reporting)
- [Consent and tracking order](#consent-and-tracking-order)
- [Rewarded economy calibration and ad-format trade-offs](#rewarded-economy-calibration-and-ad-format-trade-offs)
- [Monetization-gameplay firewall and per-user ad tolerance](#monetization-gameplay-firewall-and-per-user-ad-tolerance)

## Before launch: `app-ads.txt`

Host `app-ads.txt` at the root of the developer website linked in both App Store and
Google Play listings before launch. Derive the AdMob line from your `publisherId` via
API when available, and fetch third-party mediated seller lines from each network's
dashboard via harness browser
([browser automation ladder](../../publish/references/browser-automation.md)). Missing
or mismatched lines silently cut fill and `eCPM`.

## Rewarded ads

Rewarded ads are player-chosen and carry the best retention profile when framed honestly.

- **Name the reward before the tap.** State the exact item, currency amount, or action the
  player gets before loading or starting the ad.
- **Verify on the server.** Issue a single-use verification token per impression, pass it as
  Google's server-side verification (`SSV`) option (for example, AdMob SSV → RevenueCat
  Rewards webhook, or your own callback), and credit idempotently by transaction ID. Never
  grant meaningful currency purely client-side.
- **Pay from a server constant.** Ignore the amount carried in a webhook or dashboard rule
  except as a sanity ceiling; credit from your server constant so a stale dashboard value
  cannot mint runaway currency. Use distinct ad units and reward/currency codes for distinct
  placements so rules and revenue reporting stay separate.
- **Dual daily cap.** Cap credited views on both the player's local calendar day and a
  rolling 24-hour window so timezone changes cannot reset the limit. Check remaining
  allowance before preloading so zero-remaining states never waste ad requests.
- **Timeouts that match reality.** Bound ad load (~30 s) and open-after-show (~30 s). Do
  not aggressively time out an ad already on screen: multi-ad pods and advertiser click-outs
  can run for minutes. Use only a generous backstop (~15 min), and treat an unreadable
  close or backstop as "may have earned" so the caller still checks server verification.

## Interstitials

- **Protect new players and subscribers.** Hold back all interstitials during a new
  player's onboarding grace period (for example, the first 7 full days after onboarding
  ends). Trials and active subscribers never see them; lapsed subscribers resume seeing
  them.
- **Pace every session.** Never show an interstitial on the first round or action of a
  session, and never twice in a row. Cap strictly (for example, at most 1 per session and
  3 per local day).
- **Bridge cleanly to ad-free.** Follow an interstitial with a calm "Go ad-free" card that
  opens the paywall.
- **Never block play.** Preload ahead of natural breaks, bound load (~45 s) and show
  (~90 s), mute and pause all game audio around `show()`, ignore stray taps for a moment
  after dismissal, and treat every failure as a clean fall-through back to gameplay.
- **Test IDs outside production.** Use the network's test ad unit IDs in every non-store
  build. Clicking your own live ads can close the account.

## Ad revenue reporting

Forward impression-level revenue data (`ad_revenue`, such as AdMob `PAID` events:
`revenueMicros`, `currency`, `precision`, `network`, `impressionId`, and `placement`)
to analytics, attribution, or RevenueCat. Log load failures as `ad_load_failed`. Wrap
every reporter call in error handling so a telemetry bug never interrupts the ad flow
or blocks returning to the game.

## Consent and tracking order

Two separate prompts apply on mobile: the regional privacy consent form (for example,
Google `UMP` for EEA, UK, and applicable US states) and Apple's App Tracking Transparency
(`ATT`) prompt.

- **Ask before tracking starts.** Gather consent in the order your ad SDK's current guide
  requires, let each answer settle, then start attribution SDKs, request ads, and read
  tracking identifiers.
- **No watchdog skip.** Never let a timer dismiss the consent primer or start attribution
  without an answer. That pattern causes App Store Guideline 2.1 rejections because a slow
  tap skips the system dialog.
- **Request `ATT` only while foregrounded and active.** iOS drops requests made while
  backgrounded or inactive and returns `notDetermined` without showing a prompt. When a
  request returns `notDetermined`, show the primer again; after at most 2 unanswered
  attempts, continue *without* tracking and ask again on the next launch.
- **Bound only the stored-status read.** Give the initial status lookup a short timeout
  (~5 s), treating a timeout or error as `undetermined` (safe to ask), never `unavailable`
  (which would start tracking unasked).
- **Honor "no".** Declining consent means non-personalized ads or no ads, not a worse game.
  Match ad content ratings to the game's age rating, and declare every SDK's data use in
  both store privacy disclosures.

Check current rules for external payment links, loot boxes, and children's privacy in each
market you ship.

## Rewarded economy calibration and ad-format trade-offs

- **Calibrate rewarded payouts to session income.** Make each optional reward feel
  worth tapping (for example, aiming for `40–60%` opt-in across active players) without
  dwarfing normal play or collapsing IAP demand. High-fit placements include: **revive /
  second wind**, **`2×` run reward**, **free shop reroll**, **timer skip**, and
  **daily bonus boost**.
- **Format trade-offs:**
  - *Rewarded video:* highest eCPM and best player sentiment.
  - *Interstitials:* natural breaks only, capped tightly, protected by onboarding grace
    and Remove Ads IAP.
  - *Banners / MRECs / App Open / native ads:* typically lower eCPM with high
    accidental-click and AdMob-policy risk in fast action games. Consider them mainly in
    calm portrait puzzle/board games when anchored far outside active tap zones.

## Monetization-gameplay firewall and per-user ad tolerance

- **Hard firewall from gameplay state:** never feed `eCPM`, `ILRD`, ad-fill status,
  ad-completion streaks, or revive-accept rates into difficulty, enemy stats, piece
  deals, or RNG (see
  [fair play and DDA](../../gameplay/references/fair-play-and-dda.md)).
- **Skip unprofitable interstitials:** when an interstitial returns an `eCPM` below your
  retention-break-even floor, suppress it — protecting `D1/D7` retention often beats
  fractions of a cent.
- **Per-user ad-tolerance pacing:** static global caps (`1/session`, `3/day`) ignore
  differences between players. Measure quit rate immediately after the `N`-th
  interstitial (`ad_exit_rate_by_n`), session length drop, and rewarded opt-in
  elasticity across cohorts. Suppress forced interstitials for players showing sharp
  post-ad exits while keeping optional rewarded placements available.
