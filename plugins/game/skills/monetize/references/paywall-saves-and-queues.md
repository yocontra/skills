# Paywall timing, save flows, offer queues, and fairness

Strong conversion comes from asking at the right moment, backing off cleanly when a
player says no, and never stacking competing popups. All patterns here follow Apple and
Google rules and stay transparent with players.

For subscription mechanics, refunds, and D2C web shops, see [money](money.md). For
economy balance and starter bundles, see
[game economy and offers](game-economy-and-offers.md). For non-monetization bounce
saves, lapsed return gifts, and push policy, see
[churn and retention saves](../../gameplay/references/churn-and-retention-saves.md).

## 1. Silence-window and cooldown matrix

Treat quiet periods as seriously as trigger moments. Track one server- or
store-backed ledger so surfaces never step on each other:

| Event | Minimum silence before next auto-prompt | Notes |
|---|---|---|
| App launch (`Day 0`) | Suppress all auto paywalls | Let players finish the core loop first |
| Paywall dismissed / closed | `>= 24 h` (and `>= 2` sessions) | Keep the store icon manually accessible |
| Purchase completed or restored | Permanent for removed ads; `>= 14 d` for add-on offers | Celebrate first, never pitch add-ons immediately |
| Refund / billing grace error | Suppress promotional offers until resolved | Show plain billing-fix notice only |
| Frustrating loss / quit rage | `>= 1` clean win or next session | Never ambush a tilted player with a pitch |
| Daily auto-prompt ceiling | Max `1` unsolicited offer per session (`<= 2/day` across **all** `OfferQueue` modals) | Voluntary store/button taps never count |

When credits, energy, or hints hit zero, show a single clear choice (earn free via play
or rewarded ad, wait, or buy) rather than opening a full-screen subscription pitch.

## 2. Checkout-exit, cancel, and give-up save flows

When a player backs out of a checkout sheet, tries to cancel, or fails repeatedly:

- **One quiet, honest save maximum:** never trap users in multi-screen confirm-shaming
  loops ("No thanks, I hate winning"). Allow a single optional offer only when it adds
  genuine value (for example, switching from annual to a smaller monthly plan, or a
  clearly priced pause/downgrade) with an equal-weight Close button.
- **Separate trial cancels from paid cancels:** never bribe or harass users who cancel a
  free trial or have billing failures. A single optional one-line cancel-reason survey
  for paid subscribers is enough.
- **Multi-loss give-up saves:** after repeated consecutive failures, prefer a free
  gameplay assist, hint, or rewarded-ad retry ahead of a paid skip. Never rig the loss
  to manufacture the offer.
- **Measure save quality:** track `save_offer_shown`, `save_offer_accepted`, `30-day
  refund rate`, and `D14 retention` (a save that raises Day-0 cash but doubles refunds or
  kills reviews is a net loss).

## 3. Single-queue offer priority arbitration

Competing screens (daily reward, season pass, starter bundle, event card, rating prompt,
ad interstitial) must **never** fire back-to-back on the same exit or level clear:

1. **Enqueue candidates** into one central `OfferQueue` tagged with `kind`, `priority`,
   `expires_at`, and `cooldown_key`.
2. **Enforce strict priority order:** (1) critical billing/save-recovery notices,
   (2) earned player rewards they tapped to claim, (3) optional gameplay/churn lifeline,
   (4) at most one monetization offer or live-ops card, (5) store rating prompt (lowest,
   only after a calm win).
3. **Show at most one modal per natural break**, discard expired or stale candidates,
   and apply the silence cooldown even if a higher-priority item won the slot.

## 4. Ad-to-paywall continuity

When a user arrives from an ad featuring a specific mode, character, or benefit:

- **Match intent using first-party routes:** map App Store Custom Product Pages
  (`CPP`s), Play custom store listings, or deep-link campaign tags to highlight the
  matching feature copy inside your **one standard paywall layout** — preserving the
  "one paywall, every entry point" architecture and keeping raw third-party MMP payloads
  strictly measurement-only (see [attribution wiring](attribution-wiring.md)).
- **Verify honesty:** never advertise a discounted price, bundle, or unlocked mode on
  the ad that does not match the actual product shown on arrival.

## 5. Price and SKU-order segmentation guardrails

Dynamic pricing and hidden offers carry severe trust and review risk:

- **Keep base prices consistent and transparent:** avoid charging different users
  different prices for identical items based on inferred wealth, urgency, or loss
  streaks. Use regional `PPP` tiers (see [pricing](pricing.md)) and clearly labeled
  one-time new-player starter bundles instead.
- **Default-order clarity:** you may surface the plan that matches a player's stated
  usage (for example, highlighting a family/bundle tier when buying for multiple slots)
  as long as all standard tiers remain visible, clearly labeled, and priced honestly.
- **Never hide better deals selectively** behind opaque behavioral gates; compare
  conversion and `Net LTV` on clean cohort tests instead of secretive pricing rules.
