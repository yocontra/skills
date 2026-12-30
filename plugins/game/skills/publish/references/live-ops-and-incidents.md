# Post-launch live-ops, vitals, support, and sunsetting

Managing multiple live games benefits from clear health targets, instant kill switches
that bypass 24–72 h store reviews, sustainable live-ops for winners, and clean
sunsetting for losers. Google Play Android Vitals thresholds below are external platform
facts; cadences and helpers are guidance to adapt to your portfolio.

For launch week checklist, see [launch](launch.md). For churn-save offers, see
[churn and retention saves](../../gameplay/references/churn-and-retention-saves.md).

## 1. Platform vitals and stability gates

- **Google Play Android Vitals bad-behavior thresholds (`28`-day rolling window):**
  - User-perceived **crash rate:** stay well below **`1.09%`** overall (`8%` per device
    model).
  - User-perceived **ANR rate:** stay well below **`0.47%`** overall (`8%` per device
    model).
  - **Excessive partial wake locks:** stay well below **`5%`**.
  - Crossing these silently demotes store search and explore discovery.
- **iOS MetricKit & device-specific fallbacks:** watch crash clusters by OS version and
  GPU family. When a specific budget GPU triggers driver crashes in WebGL/Vulkan/3D
  shaders, route that device family to a safe fallback renderer rather than losing the
  whole market.
- **Staged rollouts:** ship updates at `5% -> 20% -> 50% -> 100%` while monitoring
  crash/ANR, Day-0 completion, and billing errors. Halt immediately if regressions hit.

## 2. Remote config and kill switches

Avoid waiting days for store review when a mode, ad placement, or event breaks:

- **Per-feature kill switches:** wrap individual game modes, ad placements, seasonal
  events, and experiments behind remote flags (`false` disables).
- **Fail open, refuse empty pools:** if the flag service times out, keep core play
  working; if disabling a mode would leave zero playable content, keep the fallback on.
- **Cache aggressively to prevent API burn:** cache flags server-side (for example,
  `~15 min` TTL) and reload client-side on **cold start and foreground resume** rather
  than polling every `60 s` in the background (which wastes millions of requests per
  month).
- **Force-update floor (`app-version-floor`):** compare client `$app_version` against a
  remote minimum version per platform to retire broken old binaries. Avoid setting the
  floor higher than a version that is **100% live** on that store, or you lock out new
  users.

## 3. Winner live-ops cadence

Once a game beats `CAC < Net LTV`, invest steady rhythm without bloating scope:

- **Bi-weekly:** refresh `2–3` new Reels opening hooks every `1–2` weeks or whenever
  IPM drops `25%+` from peak.
- **Monthly:** ship one genuine **In-App Event / Play Promotional Content** card
  (`1920×1080` text-free art, submitted `14+` days ahead; never a recurring daily
  feature, which triggers Guideline `2.3.13`).
- **Quarterly:** one substantive content update, seasonal store notes, and fresh `PPO` /
  Play Store Listing Experiment.

## 4. Portfolio support, refund defense, and sunsetting

- **Time-series momentum & curve shapes:** read both `30`-day and `180–365`-day windows
  with an absolute install/revenue floor before declaring growth. Classify each title's
  curve shape — **steady compounder**, **step-change**, **spike-and-decay**,
  **plateau**, or **decline** — so one viral day is never mistaken for sustained fit.
- **Review monitoring (`< 4.2★` spikes CAC):** run `store_reviews_watch.ts` regularly to
  cluster 1–2 star complaints (`crash`, `billing`, `ads`, `gameplay`, `localization`)
  **split by `version`** so new **regressions** stay separate from **chronic gaps**,
  and reply plainly to new written reviews.
  - Treat `< ~30` reviews as directional anecdotes and `100+` as a usable signal; write
    `"among reviewers"` rather than `"among players"`.
  - Compare across storefronts and rank themes by **frequency × severity** (a few
    launch-blocking crashes outrank many minor copy gripes). Always record **one
    `"protect this"` praise theme** so updates never break what fans love.
  - Trigger native in-app rating prompts sparingly after delight moments (Apple
    enforces max **`3` prompts per `365` days** per user).
- **Apple `ConsumptionRequest` & Play refund defense:** when consumables are refunded,
  respond to App Store Server Notification `CONSUMPTION_REQUEST` webhooks via
  `sendConsumptionInformation` **within `12` hours** *only* when `customerConsented:
  true`, with accurate, privacy-respecting usage data (whether content was consumed,
  delivery status, tenure). On Google Play, developers absorb order price minus service
  fee plus chargeback fee; handle `PendingRefundReviewNotification` real-time
  notifications via `orders.reviewrefund` **within `24` hours** with
  `obfuscatedAccountId` and usage evidence (**first call wins** — later calls return
  OK but are ignored).
- **Compliance hygiene across live titles:** handle GDPR/DSAR data deletions reliably
  across your DB, analytics, and billing provider, and track annual platform SDK/API
  level deadlines (`targetSdkVersion` each August, Xcode minimum each spring).
- **Loser sunsetting SOP:** pause all paid UA immediately, log a 3-line post-mortem
  (hook, retention, monetization), keep a crash-free low-maintenance organic listing live
  (or remove the listing cleanly with `30+` days notice for multiplayer/live-service games), and
  carry the lesson straight into the next build.

## Optional review watchdog helper

`store_reviews_watch.ts` is an optional helper to cluster complaint themes and flag
rating drops:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/store_reviews_watch.ts ./reviews.json --min-rating 4.2 --json
# Or fetch recent US App Store reviews directly:
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/store_reviews_watch.ts --app-id 1234567890 --country us --min-rating 4.2 --json
```
