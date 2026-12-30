# Ad mediation, SKAdNetwork sync, and account protection

A simple default is to start with AdMob alone while validating a game on small budgets
(such as `$10/day` experiments), then add mediation once ad volume pays back the extra
SDK weight, adapter upkeep, and integration complexity.

For placement pacing, rewarded-ad rules, `app-ads.txt`, and `UMP`/`ATT` consent order,
see [ads and consent](ads.md). For how ad revenue flows into unit economics, see
[attribution wiring](attribution-wiring.md) and [unit economics eval](unit-economics-eval.md).

## 1. Switchover threshold: AdMob alone vs mediation

| Stage | Recommended setup | Why |
|---|---|---|
| Prototype & validation (`$10/day` UA) | AdMob alone (`UMP` + `ATT` + `ILRD`) | Lowest binary weight, fastest setup, clean baseline eCPM |
| Scaling (`$100–$300/day` ad revenue or `5–10k` DAU) | AppLovin MAX, Unity LevelPlay, or AdMob Bidding | Bidding and waterfall competition typically lifts eCPM enough to justify adapter maintenance |

Avoid installing a heavy mediation stack during a 1-week prototype. Keep your ad service
behind a thin adapter interface so swapping AdMob for MAX or LevelPlay later does not
touch gameplay code.

## 2. Adapter hygiene and `SKAdNetworkItems` sync

- **Keep mediated networks tight.** Select `4–6` top-performing demand partners for your
  target regions and genres. Every extra adapter adds binary size, cold-start work,
  privacy disclosures, and crash surface.
- **`SKAdNetworkItems` parity.** Every mediated network requires its own
  `SKAdNetworkItems` entries in `Info.plist` (typically `45–50+` IDs for a multi-network
  stack). Regenerate the list whenever you add or bump an adapter, and verify presence in
  release preflight (`bun run ${CLAUDE_PLUGIN_ROOT}/scripts/release_preflight.ts ./release-preflight.json`).
- **`app-ads.txt` parity.** Merge every active demand partner's authorized seller lines
  into your hosted `app-ads.txt` before flipping mediation live. Missing lines quietly
  depress fill and eCPM.
- **Privacy manifest updates.** Update Apple `PrivacyInfo.xcprivacy` and Google Play
  Data Safety declarations whenever you add a new ad network SDK.

## 3. AdMob account protection ("ad serving limited")

An invalid-traffic flag freezes ad revenue across the entire account, not just one game.

- **Zero live ads in dev or QA builds.** Gate ad unit IDs by build environment and
  register physical dev phones as test devices in AdMob UI via harness browser
  ([browser automation ladder](../../publish/references/browser-automation.md)). Assert
  test/live key separation in `release_preflight.ts`.
- **No bots or automated taps on live ads.** Automated test suites, emulators, and CI
  runs must stub the ad adapter or use official test IDs.
- **Clean placement geometry.** Keep banners and close buttons well away from rapid
  gameplay tap targets, safe-area insets, and gesture edges to prevent accidental
  clicks.
- **Graceful zero-fill fallback.** Treat "ad serving limited" or no-fill responses as a
  normal state: hide unavailable rewarded prompts or substitute a capped house promo so
  players do not hit a dead button or soft lock.

## 4. Placement telemetry (`imp/DAU` and `ARPDAU`)

Log every paid impression (`ILRD`) with consistent fields so you can tune placements and
detect mediation regressions:

- `placement` (for example, `rewarded_revive`, `rewarded_double_coins`, `interstitial_level_end`)
- `network` (the winning demand source reported by the SDK)
- `precision` (`exact`, `estimated`, `publisher_provided`, or `unknown`)
- `revenueMicros`, `currency`, and `impressionId` (exact revenue per impression rather than averaged eCPM)

Track **`imp/DAU`**, **`ARPDAU`**, and **eCPM per placement** right beside D1/D7
retention in PostHog. If a new interstitial frequency cap raises `imp/DAU` while D1 or D7
retention falls, roll it back.
