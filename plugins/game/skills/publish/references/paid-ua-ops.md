# Paid UA operations, SKAN 4.0, and `$10/day` guardrails

These starting guardrails help you run lean, readable paid tests (for example,
**`$10/day` per game**) without starving learning or burning spend on broken ad sets.
Adjust budgets, wave lengths, and thresholds to match your genre CPI and cohort speed.
Once `CAC < Net LTV` on mature attributed cohorts, scale systematically.

For creative production and safe-zone QA, see [cinematic Reels ads](reels-ads.md). For
Apple Ads and Google App Campaigns structure, see [marketing](marketing.md). For
end-to-end attribution wiring, see [attribution wiring](../../monetize/references/attribution-wiring.md).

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
- **Creative fatigue:** refresh `2–3` new hooks when frequency rises and IPM drops
  `25%+` from peak.
- **Owner spend boundary:** agents generate paused campaign drafts (`status=PAUSED`) and
  anomaly recommendations; flipping live campaigns on or raising live daily budgets
  requires owner confirmation or pre-approved caps.
- **Apple Ads Platform API v1:** `api.ads.apple.com/v1` replaces Campaign Management
  current Apple Ads API version (verify live Apple deprecation notices). Pass
  `X-AP-Context: adAccountId=<id>`, use top-level resources and `POST .../query` lists,
  and remember reports default to UTC (pass `ORTZ` for account timezone).

## 4. Optional guard helper (`ua_guard.ts`)

`ua_guard.ts` is an optional helper to validate campaign drafts before uploading and
scan live insights for runaway spend or fatigue:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/ua_guard.ts --check-draft ./meta-draft.json --max-daily-usd 10 --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/ua_guard.ts --check-live ./meta-insights.json --target-cpi 1.50 --json
```
