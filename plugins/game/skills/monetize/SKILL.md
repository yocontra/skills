---
name: monetize
description: Earn from a game and measure unit economics — ads (AdMob, UMP/ATT), IAP/subs (RevenueCat), Meta-to-PostHog attribution wiring, PostHog dashboards, LTV vs CAC/ROAS, retention. Use for game monetization, attribution wiring, PostHog dashboards, LTV vs CAC, or picking winners. Reels/ASO → publish.
argument-hint: "[game, model, or question]"
effort: medium
---

$ARGUMENTS

# Monetize and measure

Players pay for a game they already want to play. If few come back the next day, fix the
game first (`/game:gameplay`), because no paywall will repair it.

[The bar](../../shared/bar.md) holds the fixed outcomes (and store, privacy, and ad
policies are external constraints). Everything else here is guidance and starting
defaults — adapt stacks, benchmarks, and scripts to the game and use stronger methods
when available.

- [Pricing](references/pricing.md): unit economics, premium/PC KPIs, sub/IAP tiers, price tests, and regional `PPP` pricing.
- [Game economy and offers](references/game-economy-and-offers.md): hybrid-casual offer stack, currency balance, ten economy mechanics (sinks, pricing, scarcity, faucets, durability, crafting, restocking, inflation, risk, endgame), and fraud/anti-cheat defense.
- [Money](references/money.md): subscriptions, paywalls, IAP packs, refunds, D2C web shops/steering, and cross-platform wallet isolation.
- [Paywall design and experiments](references/paywall-design-and-experiments.md): on-screen anatomy, Guideline `3.1.2` rules, worst-case Android/locale layout checks, and `ITT` A/B experiment rigor.
- [Paywall saves and offer queues](references/paywall-saves-and-queues.md): silence windows, checkout-exit/cancel save ethics, single-queue priority arbitration, ad-to-paywall continuity, and price-segmentation fairness.
- [Ads and consent](references/ads.md): AdMob rewarded calibration, format trade-offs, `app-ads.txt`, ILRD, and `UMP`/`ATT` order.
- [Ad mediation](references/ad-mediation.md): MAX/LevelPlay switchover, `SKAdNetworkItems` sync, and AdMob account protection.
- [Measurement](references/measurement.md): event taxonomy, attribution, store-report traps, and experiments.
- [Attribution wiring](references/attribution-wiring.md): end-to-end Meta/Google/Apple Ad -> Store (`CPP` / Play Referrer AES-256-GCM) -> PostHog / RevenueCat / AdMob `ILRD` + postbacks (including serverless games).
- [Service map and checklist](../publish/references/service-setup.md): cross-service wiring checklist, live read-back proof, and read-only multi-game audit script (`service_check.ts`).
- [PostHog dashboards](references/posthog-dashboards.md): 5 standard dashboards for D1/D3/D7 retention, FTUE bounce, churn, paywall/ad funnels, and tracking health (`posthog_dashboards.ts`).
- [Unit economics eval](references/unit-economics-eval.md): reconciling Meta, AdMob, RevenueCat, store reports, and PostHog for LTV vs CAC and Kill/Scale verdicts (`reconcile_snapshot.ts`, `flywheel_eval.ts`).

For engagement loops and churn saves, see
[engagement and feedback loops](../gameplay/references/engagement-and-loops.md) and
[churn and retention saves](../gameplay/references/churn-and-retention-saves.md) in
`/game:gameplay`. For Instagram Reels creative and ASO, see
[Reels ads](../publish/references/reels-ads.md) and [ASO](../publish/references/aso.md);
for Meta, Apple Ads, and Google App Campaigns operations, see
[paid UA ops](../publish/references/paid-ua-ops.md) in `/game:publish`.

## Pick a model that fits the loop

| The game is | Usual fit |
|---|---|
| A story or a premium experience, on PC or console | Paid up front, then expansions |
| Short sessions, broad audience, mobile | Rewarded ads first, a few interstitials at natural breaks, one purchase that removes them |
| Deep progression, long life | Cosmetics, expansions, or a season; a subscription only when it gives something new all the time |
| For children | Paid up front, or a parent-gated purchase; no third-party ads or analytics |

Mix with care. Each addition has to earn more than it costs in retention. Sell more of what
players love, never relief from a problem you made for them.

## Principles

- Offer at the moment a player feels the need, such as reaching a limit or finishing
  something good. Not on first launch, and never during play.
- Say the price, the period, the trial, and what happens after it, in plain words. The offer
  on the button is the offer that is charged.
- A purchase works once, everywhere the player signs in, and survives a crash, a
  reinstall, and a refund. Restore is easy to find.
- An ad that fails to load never blocks the player. Someone who paid never sees one.
- Show the odds before any random item is bought. No fake scarcity, no confusing
  currencies, no hidden cancel. Those lose reviews, ratings, and appeals.
- Ship measurement in the same change as the money, and watch retention next to revenue.
  Revenue that rises while next-day return falls is a loan.

Use the project's existing stack. With none, a workable set is the store's own billing
under RevenueCat, AdMob with its consent tool, and PostHog. Read their current docs, since
SDKs and store rules change often. PC and console stores have their own purchase systems,
and most players there do not accept ads.

## Did it work?

Before launch, write down the few numbers that would change your mind: first session
finished, next-day and week return, share who pay, and revenue per player. After each
release, compare like groups of new players. When helpful, you can score games on
`Net LTV` vs `CAC`, `ROAS`, retention, and creative funnel health with
`bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flywheel_eval.ts <snapshot.json> --json`. Then
name the biggest leak and go and fix it with the skill that owns it.

Report the model and why, what was wired, which purchase, restore, refund, and consent
paths you ran in a sandbox and which you did not, and the numbers to watch with their
current values, or "not yet known".

## Next step

When `ROAS >= 1.0` and retention holds, graduate winning creatives in
[paid UA ops](../publish/references/paid-ua-ops.md). When `D1`/`D7` lags, return to
[gameplay](../gameplay/SKILL.md) before increasing spend; when Hook/Hold lags, iterate
creative in [Reels ads](../publish/references/reels-ads.md).
