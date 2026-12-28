# Game economy and hybrid-casual offer stack

SaaS-style subscriptions alone rarely clear `$1.50–$4.00` US mobile CPIs for compact
games. Pair fair, well-paced IAP offers with balanced soft and hard currency economies so
engaged players have satisfying ways to spend without hitting pay-to-win walls.

For subscription mechanics, trials, and server-authoritative fulfillment, see
[money](money.md). For tier math and `PPP` pricing, see [pricing](pricing.md). For ad
pacing and mediation, see [ads](ads.md) and [ad mediation](ad-mediation.md).

## 1. Hybrid-casual offer stack

Use this table as a starting menu — pick only the offers that fit your game's loop:

| Offer | Typical price | Role | Guidance |
|---|---|---|---|
| **One-time Remove Ads** | `$2.99–$5.99` | High-converting first purchase for ad-averse players | Removes forced interstitials only; keep optional rewarded ads available |
| **Starter Bundle** | `$0.99–$2.99` | Breaks the first-purchase barrier (`2–3×` value + signature item) | Never-paid players only, real `72 h` window once per account on server |
| **Season / Battle Pass** | `$4.99–$9.99` | Rewards repeat play over `30` days with cosmetics & resources | Keep free track rewarding; avoid silently expiring paid items |
| **Piggy Bank / Progress Vault** | `$1.99–$4.99` | Stores bonus currency earned through play for optional unlock | Cap vault cleanly and show exact contents before purchase |
| **Currency / Breadth Packs** | `$0.99 / $4.99 / $19.99 / $49.99` | Serves urgency and deep players (monotonically better value per dollar) | Align shop costs to pack sizes to avoid frustrating leftover balances |
| **Subscription (optional)** | Monthly + Annual | Best only when the game delivers continuous live content or perks | Grant recurring currency stipends on paid conversion rather than free trials |

## 2. Soft vs hard currency source-sink balance

Model your economy on one sheet before launching paid UA:

- **Soft currency (earned in play):** drives core upgrades, cosmetics, and loop rhythm.
  Target enough income per session that players finish each play session with one clear
  upgrade or progress step.
- **Hard currency (scarce, earned slowly + bought):** speeds convenience, unlocks
  cosmetics/breadth, or buys retries. Avoid gating basic core completion behind it.
- **Source-to-sink health:**
  - If **sources >> sinks**, players hoard infinite currency and shops die (inflation).
  - If **sinks >> sources** too early, players hit a frustration wall and churn on D1–D3.
  - Pair every major new source (events, streak gifts, rewarded ads) with a meaningful
    sink (cosmetics, prestige tiers, collection upgrades).
- **Guard anti-churn gifts:** isolate retention/comeback gifts from paid pricing and
  cap them per UTC/local day (for example, `<= 1`/day keyed by stored day) to stop
  device clock-rollback exploits.

## 3. Economy diagnostics in PostHog

Track these four numbers by `account_day` and progression stage:

- **Currency balance `p50` / `p90`** (spots runaway hoarding or chronic zero-balance
  starvation).
- **Sink-to-source ratio** over `7`-day windows (healthy live loops stay near
  `0.7–1.0`).
- **First-pinch stage** (the exact level or minute where players first lack currency —
  aim to land it *after* the player is invested, past the Day-0 proxy event).
- **Offer conversion & D7 retention side by side** (an offer that lifts revenue while
  dropping D7 retention is borrowing against future growth).

## 4. Economy, IAP, and payment fraud defense

Right-size defenses to the risk tier (avoid heavy DRM on offline single-player games):

- **Double-spend / dupe prevention:** wrap currency deductions and item grants in
  atomic database transactions with idempotency keys (`transaction_id`, `claim_id`).
- **Receipt & signature validation:** validate Apple, Google, Steam, and web receipts
  server-side before crediting paid currency or entitlements.
- **Async leaderboard integrity:** verify suspicious high scores with deterministic
  replays or statistical sanity bounds rather than trusting raw client score posts.
- **Key resellers, VPN arbitrage, and chargebacks:** monitor abnormal regional `PPP`
  switches, protect D2C web checkouts with 3DS/velocity checks and delivery evidence
  logs, and weigh stolen-key revocation against legitimate-player trust on Steam.
  Separate suspected bots from real cohorts in analytics and ad-reward payouts.
