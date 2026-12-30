# Paid UA operations, SKAN 4.0, and `$10/day` guardrails

These starting guardrails help you run lean, readable paid tests (for example,
**`$10/day` per game**) without starving learning or burning spend on broken ad sets.
Adjust budgets, wave lengths, and thresholds to match your genre CPI and cohort speed.
Once `CAC < Net LTV` on mature attributed cohorts, scale systematically.

For creative production and safe-zone QA, see [cinematic Reels ads](reels-ads.md). For
trailers, playables, and code-driven motion, see
[trailers and playables](trailers-and-playables.md). For end-to-end attribution wiring,
see [attribution wiring](../../monetize/references/attribution-wiring.md).

**Retention beats install price.** Judge every campaign, country, and keyword on D1/D7
retention and payers — never raw CPI or install count. Pause misleading tool or utility
terms that install cheaply and churn on Day 0.

## 1. Creative isolation at `$10/day` per game

Dumping `6–10` Reels variants into one `$10/day` Meta ad set breaks testing: delivery
algorithms quickly spend ~`80%` on whichever clip earns the first cheap clicks and starve
the rest.

- **Test `2–3` hooks per `$10/day` ad set** (against one shared body and CTA) so each
  variant reaches `>= 1,000–2,000` impressions before you judge Hook Rate and Hold Rate.
- Test additional hooks in **sequential `3–4` day waves** (or isolated ABO test sets
  when you raise the test budget), never all at once in a tiny budget pool.
- Keep targeting **broad** (country + OS + age rating); let the creative select the
  audience. Exclude converters where supported.
- Note iOS 14+ campaign slot limits on Meta — consolidate winning creatives into one
  evergreen Advantage+ App Campaign instead of multiplying parallel iOS campaigns.

## 2. iOS SKAN 4.0 / AdAttributionKit and Meta AEM

On iOS without ATT consent, SKAdNetwork / AdAttributionKit postbacks are the primary
signal ad networks bid on:

- **One SKAN owner.** Let either your MMP (such as AppsFlyer) or a single network SDK
  call `updatePostbackConversionValue` — avoid having two SDKs overwrite each other.
- **Endpoint configuration:** set `NSAdvertisingAttributionReportEndpoint` in
  `Info.plist` (trailing slash required by MMPs such as AppsFlyer).
- **Design all 3 SKAN 4.0 postback windows:**
  - **Window 1 (`0–48 h`, fine 0–63 + coarse):** encode onboarding completion, your
    Day-0 high-signal proxy event (for example, second core-loop completion), early
    session count, and first revenue/trial bucket.
  - **Window 2 (`Days 3–7`, coarse `low`/`medium`/`high`):** encode D3–D7 return and
    cumulative revenue tier.
  - **Window 3 (`Days 8–35`, coarse `low`/`medium`/`high`):** encode retained payer,
    renewal, or high-LTV whale bucket.
- **Pair with Meta AEM and keyword-free iOS `CPP`:** Aggregated Event Measurement
  improves iOS reporting alongside the keyword-free App Store `CPP` download/revenue
  feed (see [attribution wiring](../../monetize/references/attribution-wiring.md)).

## 3. Scaling and kill-switch rules

- **Hold `$10/day` until `CAC < Net LTV`** on cohorts mature enough to evaluate (or a
  validated D7→D30 `pLTV` curve).
- **Scale winners gradually:** `+20–30%` daily budget every `3–4` days while marginal
  ROAS stays above `1.0`. Abrupt `5×` jumps reset learning and spike CPI.
- **Early bleed guard:** flag or pause any ad set that spends `>= 3×` target CPI with
  zero installs, or runs `> 1.5×` target CPI past `1,500+` impressions.
- **Creative fatigue:** refresh `2–3` new hooks every `1–2` weeks or whenever frequency
  rises and IPM drops `25%+` from peak.
- **Owner spend boundary:** agents generate paused campaign drafts (`status=PAUSED`) and
  anomaly recommendations; flipping live campaigns on or raising live daily budgets
  requires owner confirmation or pre-approved caps.

## 4. Apple Ads (App Store search)

- **Structure by intent:**
  - **Brand Exact:** defend your game's name cheaply.
  - **Category Exact:** group by player intent and pair each group with a matching Custom
    Product Page (`CPP`; at most one active `CPP` ad alongside the default per group).
  - **Discovery:** separate broad keywords from a low-bid **Search Match Only** ad group
    that carries every exact keyword as an exact negative.
- **Bid math and cadence:** set each ad group's `CPA` cap to target cost per install `T`,
  and each keyword's max tap bid to `T × tap-to-install rate`. Tune twice weekly: pause
  after 10+ taps above `1.5×T` or `3×T` spent with zero installs; promote Discovery search
  terms with 2+ installs at `<= T` to Exact and add them as exact negatives in Discovery.
- **Hold budgets.** Low impressions at target bids is expected; never raise a daily budget
  just to chase volume.
- **Apple Ads Platform API v1:** `api.ads.apple.com/v1` replaces the legacy Campaign
  Management v5 API (verify live Apple deprecation notices). Pass
  `X-AP-Context: adAccountId=<id>`, use top-level resources and `POST .../query` lists,
  and remember reports default to UTC (pass `ORTZ` for account timezone).

## 5. Google App Campaigns (Play, AdMob, YouTube, Search)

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

## 6. Optional guard helper (`ua_guard.ts`)

`ua_guard.ts` is an optional helper to validate campaign drafts before uploading and
scan live insights for runaway spend or fatigue:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/ua_guard.ts --check-draft ./meta-draft.json --max-daily-usd 10 --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/ua_guard.ts --check-live ./meta-insights.json --target-cpi 1.50 --json
```
