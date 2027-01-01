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

## 5. Ten economy mechanics to build on purpose

Each one is cheap to add and easy to break. Show the numbers in game before the player
commits, and test each with a simulated player before launch.

| Mechanic | Build it | Example | Common mistake |
|---|---|---|---|
| **Gold sinks** | Measure gold per run by player level, then price a useful service that saves a trip (field repair) and keep the town version free | A run pays `120`, repair costs `40`, banking `80` makes a `400`-gold sword take five runs | A death tax that leaves struggling players too broke to retry |
| **Dynamic pricing** | Set a base price, define a shortage threshold, and show the next price before a bulk purchase confirms | Apples cost `5`; the last two cost `8`; the next delivery resets the price | Letting players buy at the old price and sell straight back at the new one |
| **Resource scarcity** | Put one bottleneck resource behind a choice of routes and keep a basic option that needs none of it | One lump of coal: forge a steel blade or save it for a reinforced pick | Locking the pick behind the ore it needs to mine |
| **Currency faucets** | Tag every payout by source (loot, quest, vendor), compare equal ten-minute sessions across play styles, and test the fastest repeatable route | A courier earns `60` per trip plus `30` of loot; three trips reach a `270` mount | Counting a trade between players as new money |
| **Item durability** | Wear only on successful hits, warn with a cracked icon at about `20` uses, and let a worn tool work slowly until repair | Six hits left near a deep vein: repair now or mark the cave | Breaking a rare tool with no warning |
| **Crafting loops** | Let old gear dismantle into materials, preview the exact yield before destroying, and feed the same materials into the next recipe | Three spare swords give two shards each; six shards sharpen the kept sword | Returning enough material to craft and dismantle the same item for profit |
| **Merchant restocking** | Restock on a visible in-world schedule, show the next shipment beside the sold-out item, and refill to a cap | Two bottles bought at dusk; one left overnight; three again at dawn | Resetting stock every time the shop opens |
| **Inflation control** | Track the median price of a basket of goods, compare listings and trades with active players, and change one lever at a time | Potion prices double while ore and food stay flat: check herb spawns before cutting quest payouts | Balancing the whole market around one rare item |
| **Risk versus reward** | Separate banked gold from gold at risk, preview the next enemy and bonus, and keep the exit near the next door | Bank `100` or risk it for `250` at `50%`: the gamble averages `125` before time costs | Hiding loss rules until the player dies |
| **Endgame economy** | Find which materials pile up after the last upgrade, offer personal goals (dyes, banners, housing), and show the remaining cost of a visible target | A veteran spends `50` spare scales on a guild banner | Making every purchase stronger until old encounters are trivial |

Pair each mechanic with the diagnostics in section 3: balance percentiles, sink-to-source
ratio, first-pinch stage, and offer conversion next to D7 retention.
