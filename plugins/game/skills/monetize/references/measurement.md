# Measurement: ask first, then count

Start from the decision, not from the event list. A handful of events that answer "where do
they leave?" and "what do they love?" is worth more than hundreds of button taps.

## A set that covers most games

- First play started, first win or first session finished, tutorial steps.
- Round started and ended: mode, level, result, duration, how close it was.
- Each main feature used in a meaningful way: seen, started, finished, failed, left.
- Offer seen, purchase started, bought, failed, with the `trigger` it came from.
- Ad offered, shown, finished, failed, with placement and impression revenue.
- Frame rate, thermal state, and crash summaries by device, since slow or hot phones look
  like bored players.

Name events once in one shared registry, with fixed property names, so every platform
sends the same thing.

## Attribution

For the complete Meta/Google/Apple ad -> store -> PostHog/RevenueCat/AdMob implementation
(Play Install Referrer AES-256-GCM decryption, 18-digit ID quoting, iOS `CPP` + ASC
3-day settle ingest, boot buffering, and postback mapping), see
[attribution wiring](attribution-wiring.md). For ready-to-provision PostHog dashboards,
see [PostHog dashboards](posthog-dashboards.md).

- **First-touch per `(user, source)`.** Store one immutable row per player and source so
  reinstalls never overwrite original acquisition. Combine your MMP's install conversion
  data (for example, AppsFlyer GCD; note Meta and TikTok campaign fields read `restricted`
  until user-level terms are accepted) with Android's verbatim Google Play Install Referrer
  (`utm_content` carries Meta's encrypted campaign payload).
- **Measurement only.** Ad-network attribution data is licensed to evaluate campaigns; never
  target, gate, or message players by it.
- **Choose one RevenueCat/AppsFlyer variant (avoid double-counting).** Either send
  `$appsflyerId` to RevenueCat and enable RevenueCat's AppsFlyer integration (**Variant A**
  — remember the last ID sent per `(appUserId, mmpId)` because `$appsflyerId` is
  immutable), or set `$appsflyerId` to `null` and keep that integration disabled
  (**Variant B**, consent-minimized). See [attribution wiring](attribution-wiring.md).
- **Pick a fast Day-0 UA proxy.** Day-1 retention is often too sparse for ad-network
  bidding. Choose one Day-0 action after the tutorial that strongly predicts D1 return (for
  example, a second core-loop completion) as the bidding event, while judging campaigns on
  real D1/D7 retention and payers. Keep **predictor and retention windows strictly
  disjoint**, include all eligible signups in the denominator, isolate immature cohorts
  instead of marking them churned, and confirm on a later cohort (correlation ≠
  causation).

## How the numbers lie

- **Servers are not players.** Background jobs, pushes, and server events make retention
  look several times better. Filter retention queries to client-emitted events only.
- **Robots and testers.** Store review bots, your own team, and test devices belong in a
  filter from day one.
- **Broken identity.** Resetting or creating IDs while a session restores makes ghosts and
  splits real people. Join the anonymous ID to the account once.
- **Client success is not revenue & never double-count.** Take money from store
  notifications. When ingesting both store S2S events and RevenueCat webhooks, designate
  **one authoritative revenue source** (and exclude RevenueCat's duplicate copies of
  Stripe/web-shop charges). Filter **`isFamilyShare = 0`** when counting unique paying
  subscribers, normalize `periodType` and status casing, and keep **trial vs. direct
  cohorts** separate (never judge annual renewal at D30).
- **Future timestamps & ClickHouse guards.** Always filter `timestamp <= now()` (skewed device
  clocks emit future timestamps). In ClickHouse, never use `FINAL` on raw event
  ingestion tables and never nest `sum(uniqMerge(...))`.
- **Overlapping store reports.** App Store Connect daily analytics instances overlap the
  prior 2–3 days; deduplicate by date using the newest instance or totals double-count.
  Detailed reports suppress small buckets (often half of downloads), so read totals from
  the Total report.
- **Ad-network "Installs" vs accounts.** Network install counts mix view-through installs
  and redownloads. Compare new accounts against tap-through plus view-through *new
  downloads*, not raw Installs.
- **Mixed groups.** Compare players by install date, app version, and source. A sale or a
  featured spot changes who arrives, not how good the game is.
- **Small samples.** A few hundred players cannot settle a small difference. Say so, and
  watch people play instead.

Use one attribution partner, or none. Respect opt-outs, consent, and Global Privacy
Control, and mask what players type in session replays.

## Experiments and flags

Test big, visible differences, one at a time, with the measure and the stopping point
written down first. Check retention even when the test is about money. Remove the loser and
the flag. A flag also turns off a broken feature without a store release. For
intention-to-treat (`ITT`) denominators, `SRM` checks, and maturity windows on paywall
tests, see [paywall design and experiments](paywall-design-and-experiments.md).

## Ratings

Ask with the platform's own prompt, after a good moment, never in the first session, and
rarely. Do not filter unhappy players away from it.
