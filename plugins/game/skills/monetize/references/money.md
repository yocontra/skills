# Money: subscriptions, paywalls, and purchases

For tier math, trial lengths, regional `PPP` pricing, and price-test rollback rules, see
[pricing](pricing.md). For ads, server-verified rewarded views, `app-ads.txt`, and
`UMP`/`ATT` consent order, see [ads and consent](ads.md).

## One paywall, every entry point

Use one shared paywall screen driven by the live store or RevenueCat offering. Pass a
`trigger` parameter solely for analytics attribution; keep perks, pricing display, and
layout consistent across entry points.

- Every perk row must map to a perk the server actually enforces. Remove copy for free,
  legacy, or retired perks right away.
- Never block paywall rendering on a slow game server. Load live store tiers first with a
  short wait (about 1.5 s) for optional server-gated perk flags, and reserve fixed room for
  optional rows so layout never shifts when a response arrives late.

## When to interrupt

Automatic Day-0 paywalls hurt retention and convert poorly. Open the paywall on its own
only at two earned moments:

1. **A real limit the player reached.** For example, hitting a free collection, inventory,
   or daily allowance cap.
2. **One quiet Day 3+ prompt.** Once per account from local calendar Day 3 after onboarding,
   after the session's first minute and once other recaps/modals clear, and only for a
   player the store still gives a free trial. Claim it on the server so reinstalls and
   second devices do not show it again. Players without trial eligibility see nothing
   automatic.

Every other paywall opens only when the player taps a paid offer or locked feature.

## Trial transparency and layout

- **Preselect annual when trial-eligible** (otherwise monthly with trial, then annual).
  Compute per-month cost, savings percentage, and struck-through price from live store
  prices at runtime; never hardcode currencies or discounts.
- **Show a plain trial timeline** to trial-eligible players: today starts access, reminder
  before billing, then recurring price unless cancelled. On Google Play, explicitly state
  that Play asks for a payment method and charges nothing during the trial.
- **No trial left:** show the same screen without the trial timeline and with a plain
  subscribe button.
- **Send a trial-ending reminder** about 2 days before billing (daytime window, once per
  trial, never if already cancelled). Name the plan, end date, and where to cancel — avoid
  hardcoded prices because storefront currencies vary.

## Subscription retention and billing states

- **Never delete lapsed progress.** When a trial or subscription ends, grant a grace window
  (for example, 7 days) to choose active items, then lock overflow read-only until space
  opens or the player resubscribes.
- **Payment-problem banner.** When a renewal enters billing retry or grace, surface a
  sticky, dismissible-per-occurrence banner linking straight to the store's subscription
  management screen.
- **Cancel reason without bribes.** When a first-period paid subscriber disables renewal,
  optionally send one quiet in-app inbox note (no push, once per account) with one-tap
  reasons and no discount or guilt offer. Never send it for trial cancels, billing failures,
  or refunds.
- **Weekly stipends beat packs.** Granting recurring soft currency (weekly rather than
  monthly) gives subscribers a reason to return each week and can beat packs per dollar.
  Grant the first stipend on trial conversion or paid purchase, never during a free trial.

## IAP packs and starter bundle

- **Four clean tiers.** Show about 4 packs (for example, `$0.99`, `$4.99`, `$19.99`,
  `$49.99`) with monotonically increasing bonus per dollar. Leave retired SKUs active in
  store offerings so older installed builds never break.
- **Shared catalog, never SKU parsing.** Map fulfillment amounts from one shared product
  catalog, never by reading digits out of legacy product IDs.
- **One-time starter bundle.** Offer a high-value `$0.99` starter bundle only to never-paid
  non-subscribers, with a real time window (for example, 72 hours from first impression)
  enforced once per account on the server. Surface it in top-up prompts when it covers the
  shortfall.
- **Store ID differences.** Google Play reports subscriptions as `productId:basePlanId`;
  the App Store reports the bare `productId`. Normalize on the base ID.
- **Price changes.** On price updates, explicitly set App Store `preserveCurrentPrice` and
  Google Play `basePlans:migratePrices` so existing subscribers land in the intended
  cohort.

## Server-authoritative fulfillment and refunds

- **One source of truth.** With a server, let the server decide what a player owns from
  store notifications, and have the app and webhook share one idempotent path keyed by
  transaction ID. Without a server, rely on verified on-device store entitlements.
- **`unknown` is a third state** next to `paid` and `free`. Showing a paywall to a
  subscriber because the network was slow is worse than showing nothing.
- **Stable player ID first.** Tie purchases to a stable account ID before the first buy, or
  they stay stuck on an anonymous device record.
- **Out-of-order webhooks.** Notifications arrive late, twice, and out of order. Re-read
  current store state before revoking access.
- **Atomic refunds and reversals.** Handle refund webhooks in a single database transaction:
  mark refunded, claw back granted currency, remove unopened bundle items or purchased
  capacity slots, and re-lock overflow (never delete history). Record exactly what the
  refund removed so a `REFUND_REVERSED` webhook restores only what was clawed back without
  double-minting items that were already opened.
- **Sandbox and reviewers.** Decide how production treats sandbox purchases: beta builds and
  App Review both buy in the sandbox against production servers. Ensure reviewers can reach
  every purchase without special accounts, regions, or hours of play.

Test buy, cancel, pending approval, restore on a second device, refund, refund reversal,
expiry, upgrade, billing retry, and the app dying mid-purchase.

## Direct-to-consumer (D2C) web shops and regional steering

For mid-core and live-service games with repeat payers (`ARPPU`-heavy titles), a web
shop can drop `30%` store fees to roughly `5–10%` Merchant-of-Record fees (for example,
Stripe, Paddle, Xsolla, FastSpring, Appcharge, or RevenueCat Web Billing). For `$0.99`
impulse titles on the `15%` Small Business tier, checkout friction rarely pays back.

- **Check regional steering compliance first:** US anti-steering rules, EU DMA external
  offer terms/fees, South Korea/Japan external payment rules, and Google Play User
  Choice / Alternative Billing rules change frequently — confirm current Apple/Google
  entitlements and fee disclosures before adding in-app link-outs.
- **Transparent savings-link pattern:** where permitted, show honest side-by-side price
  comparisons (for example, mobile browser vs. in-app store pricing such as
  `"$5.99 vs. $7.99"` and `"save up to 25%"`), open the authenticated web checkout
  using a short-lived signed handoff token, and confirm fulfillment cleanly on return.
- **Account identity linking is mandatory for delivery:** anonymous guest-only installs
  cannot claim web purchases reliably across devices. Offer clean player-ID, email, or
  sign-in linking and deliver items server-side via idempotent webhooks.
- **Defend and reconcile:** apply 3DS/velocity checks for friendly-fraud chargebacks,
  and merge web-shop net proceeds (minus MoR fees and chargebacks) into cohort `Net LTV`
  alongside store IAP and AdMob `ILRD`.

For silence windows, save-flow ethics, offer queue arbitration, and ad-to-paywall
continuity, see [paywall saves and offer queues](paywall-saves-and-queues.md).

## PC/console catalogs and cross-platform wallet isolation

- **Catalog patterns:** Early Access pricing (start lower, announce any 1.0 price raise
  weeks ahead), Deluxe/Supporter editions, **Soundtrack (OST) & Art Book DLC** (high
  margin for fans), Season/Expansion Passes, and Steam DLC/Inventory Service alongside
  console entitlement APIs.
- **Partition paid virtual currency wallets by platform:** Sony, Nintendo, Microsoft,
  and Apple restrict spending **platform-purchased virtual currency** on other
  platforms. Track paid currency balances *per platform wallet* (separate from earned
  free currency) while syncing unlocked **durable items, cosmetics, and passes** across
  platforms through one unified studio account.
