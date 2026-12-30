# Pricing and unit economics

Price from real unit economics and genre peers, then test changes with clear rollback
rules instead of guessing.

## Unit economics and margins first

Before picking price points, compute net revenue per active player and per subscriber:

- Subtract store fees (typically 15%–30% depending on small-business tiers) and VAT/tax.
- Subtract **variable cost per active player**: server compute, voice/TTS, LLM calls,
  image generation, bandwidth, and dedicated game servers.
- If an active subscriber costs more to serve than they net, fix the economics before
  buying traffic: raise the tier, meter high-cost features with soft currency, or cut
  per-call cost.

## Premium pricing (PC, console, paid mobile)

- **Anchor to genre peers and replay value**, not development hours. Underpricing signals
  low quality on Steam and removes room for healthy seasonal discounts.
- Use clean standard price points (`$9.99`, `$14.99`, `$19.99`, `$24.99`, `$29.99`,
  `$39.99`, `$59.99`).
- Run a modest **launch discount (`10%–20%`)** to convert early wishlists. Save deeper
  discounts (`30%–50%+`) for major updates and seasonal sales later so players are not
  trained to wait for markdowns.

## Subscription pricing (mobile and live-service)

- **Two clear plans (Monthly + Annual).** Avoid cluttered multi-tier grids.
- **Annual discount (`40%–50%` off 12× monthly, roughly `6–7×` monthly price).** Make
  Annual the obvious value to lift LTV and reduce early churn. Preselect Annual when
  trial-eligible, and compute per-month cost, savings percentage, and struck-through
  price dynamically from live store prices.
- **Trial length.** Use a 7-day trial for multi-day loops so players build a habit and
  feel a weekly rhythm. Reserve 3-day trials for instant-value apps. Grant recurring
  currency stipends on paid conversion, never during the free trial. Where supported on
  live-service apps (Apple monthly subscription with **12-month commitment**, non-US/SG
  on iOS 26.4+; verify live availability), consider it if upfront annual price friction
  stalls conversion.
- **Disciplined price tests.** Write down the rollback rule and minimum sample before
  changing prices (for example, roll back if trial-to-paid falls below `50%` over the
  first 60 trials, or if net LTV per paywall viewer drops). On price changes, set App
  Store `preserveCurrentPrice` and Google Play `basePlans:migratePrices` intentionally
  so existing cohorts land on the intended price.

## IAP packs and bundles

- **Four clean tiers** (entry `$0.99`, core `$4.99`, engaged `$19.99`, anchor `$49.99`
  "Best value") with monotonically increasing bonus per dollar. Keep retired SKUs active
  in store offerings so older installed builds never break.
- **Align shop prices to pack sizes** so players do not hit awkward leftover balances.
- **One-time starter bundle** (`$0.99`–`$2.99`, roughly `2–3×` base value plus a
  signature item) shown only to never-paid non-subscribers on a real time window (for
  example, 72 hours) to lower the first-purchase barrier without devaluing regular packs.
- **Subscriptions beat packs per dollar** when retention is the goal: a recurring weekly
  stipend encourages weekly return, while packs serve urgency and burst spend.
- Monetize breadth, capacity, cosmetics, and convenience — never pay-to-win walls or
  manufactured frustration.

## Regional purchasing-power pricing (`PPP`)

Store FX conversions of US prices overprice emerging markets (Latin America, Southeast
Asia, India, Eastern Europe). Set deliberate `PPP`-adjusted local tiers for growth
markets, while checking store cross-region arbitrage rules and confirming net revenue
still covers variable server or AI costs in every region.

## Directional calibration benchmarks

Treat these as starting checks, not guarantees:

- **Retention (mobile strong genre targets):** D1 `> 40%` strong (`< 30%` fix the core
  loop first), D7 `> 20%` strong (`< 15%` fix return loops), D30 `> 10%` strong;
  `DAU/MAU > 25%` signals habit. (For the minimum flywheel `SCALE` floors — `D1 >= 35%`,
  `D7 >= 12%` — see [unit economics eval](unit-economics-eval.md).)
- **Conversion:** `3%–5%+` free-to-paid or subscriber on strong mobile loops;
  trial-to-paid `> 40%`.
- **Unit viability:** track `LTV = (conversion × ARPPU) + ad LTV` against `CAC` per
  channel and country before raising paid-UA budgets.
- **Premium / PC & console:** swap D1/D7 F2P curves for wishlist-to-sale conversion
  (often `~10–20%` week one on Steam), refund rate (watch Steam's `2 h / 14 d` window
  closely for pacing/crash issues), DLC attach rate, and long-tail seasonal sale spikes.

For fairness guardrails around behavioral price and SKU-order segmentation, see
[paywall saves and offer queues](paywall-saves-and-queues.md).
