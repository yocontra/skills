---
name: monetize
description: Earn from a game — ads (AdMob, UMP/ATT, app-ads.txt), IAP, subscriptions, paywalls (StoreKit, Play Billing, RevenueCat), analytics (PostHog), retention, attribution, and ratings. Use for "monetize my game", "add ads", "why don't players pay?", "track retention". Store launch, IG Reels, ASO, paid UA → publish.
argument-hint: "[game, model, or question]"
effort: medium
---

$ARGUMENTS

# Monetize and measure

Players pay for a game they already want to play. If few come back the next day, fix the
game first (`/game:gameplay`), because no paywall will repair it.

- [Pricing](references/pricing.md): unit economics, premium/sub/IAP tiers, price tests, and regional `PPP` pricing.
- [Money](references/money.md): subscriptions, paywalls, trials, IAP packs, refunds, and reversals.
- [Ads and consent](references/ads.md): AdMob rewarded/interstitial pacing, `app-ads.txt`, ILRD, and `UMP`/`ATT` order.
- [Measurement](references/measurement.md): event taxonomy, attribution, store-report traps, and experiments.

For engagement loops and push re-engagement, see
[engagement and feedback loops](../gameplay/references/engagement-and-loops.md) in
`/game:gameplay`. For Instagram Reels creative, ASO, and paid user acquisition (Meta,
Apple Ads, Google App Campaigns), see [marketing](../publish/references/marketing.md) in
`/game:publish`.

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
release, compare like groups of new players. Then name the biggest leak and go and fix it
with the skill that owns it.

Report the model and why, what was wired, which purchase, restore, refund, and consent
paths you ran in a sandbox and which you did not, and the numbers to watch with their
current values, or "not yet known".
