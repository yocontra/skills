# Post-launch live-ops, vitals, support, and sunsetting

Managing multiple live games benefits from clear health targets, instant kill switches
that bypass 24–72 h store reviews, sustainable live-ops for winners, and clean
sunsetting for losers. Google Play Android Vitals thresholds below are external platform
facts; cadences and helpers are guidance to adapt to your portfolio.

For launch week checklist, see [launch](launch.md). For churn-save offers, see
[churn and retention saves](../../gameplay/references/churn-and-retention-saves.md).

## 1. Platform vitals and stability gates

- **Google Play Android Vitals bad-behavior thresholds:**
  - User-perceived **crash rate:** stay well below **`1.09%`** overall (`8%` per device
    model).
  - User-perceived **ANR rate:** stay well below **`0.47%`** overall.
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

- **Bi-weekly:** refresh `2–3` new Reels opening hooks before creative fatigue hits.
- **Monthly:** ship one genuine **In-App Event / Play Promotional Content** card
  (`1920×1080` text-free art, submitted `14+` days ahead; never a recurring daily
  feature, which triggers Guideline `2.3.13`).
- **Quarterly:** one substantive content update, seasonal store notes, and fresh `PPO` /
  Play Store Listing Experiment.

## 4. Portfolio support, refund defense, and sunsetting

- **Review monitoring (`< 4.2★` spikes CAC):** run `store_reviews_watch.ts` regularly to
  cluster 1-star complaints (`crash`, `billing`, `ads`, `gameplay`, `localization`) and
  reply plainly to new written reviews. Trigger native in-app rating prompts sparingly
  after delight moments (for example, `30 m` session gap, `60 d` cooldown, max `3`
  lifetime).
- **Apple `ConsumptionRequest` refund defense:** when consumables are refunded, respond
  to App Store Server Notification `CONSUMPTION_REQUEST` webhooks with accurate,
  privacy-respecting usage data (whether content was consumed, delivery status, tenure)
  so legitimate consumption is reported faithfully.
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
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/store_reviews_watch.ts --app-id 6766318561 --country us --min-rating 4.2 --json
```
