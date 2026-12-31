# Portfolio flywheel: 4 games a month (reference playbook)

This is one studio playbook for turning ideas into compact, AAA-quality mobile games,
launching them with strong ASO, testing marketability on Instagram Reels, reconciling
real unit economics across ad and revenue services, killing losers quickly, and doubling
down on winners once `Net LTV > CAC`. Adapt the cadence, chassis, and starting benchmarks
to your team and genre.

Every game in the flywheel still meets [the bar](../../../shared/bar.md): native
resolution, smooth frames through worst moments, under `800 MB` total on mobile, large
touch targets, and foldable support. Speed comes from compact scope and a shared studio
chassis rather than cutting craft.

## Contents

- [Shared studio chassis](#shared-studio-chassis)
- [Compact AAA scope](#compact-aaa-scope)
- [Weekly cadence (1 game in per week)](#weekly-cadence-1-game-in-per-week)
- [Starting kill / iterate / double-down benchmarks](#starting-kill-iterate-double-down-benchmarks)
- [Doubling down on winners (`Net LTV > CAC`)](#doubling-down-on-winners-net-ltv-cac)
- [Near-misses and losers](#near-misses-and-losers)

## Shared studio chassis

Build this foundation once and clone it for every new title so roughly 90% of build time
goes to gameplay, AAA visuals, and content:

- **Monetization & consent:** pre-wired RevenueCat offerings, AdMob rewarded/interstitial
  wrappers (test IDs outside store builds, SSV hooks), and `UMP`/`ATT` consent phase
  state machine.
- **Attribution & analytics:** session-buffered attribution reporter, server Play
  Install Referrer decryption (Meta AES-256-GCM + Google `gclid`), scheduled ASC
  downloads ingest, shared PostHog event registry (FTUE steps, Day-0 proxy event,
  `session_runway_empty`, offers, `PAID` `ILRD` ad impressions, crash/thermal markers)
  with `test`/`reviewer` flags filtered out, and the 5 standard dashboards from
  `posthog_dashboards.ts`. See
  [attribution wiring](../../monetize/references/attribution-wiring.md) and
  [PostHog dashboards](../../monetize/references/posthog-dashboards.md).
- **Churn & retention saves:** honest empty-runway hooks, close-loss lifelines,
  lapse-episode pushes with `10%` holdout, and welcome-back gifts; see
  [churn and retention saves](../../gameplay/references/churn-and-retention-saves.md).
- **Core architecture:** deterministic rules separated from rendering, versioned saves
  with migrations, explicit UI phase state machines, day-one i18n (`LocaleProfile`
  registry, split catalogs, `check-i18n` ratchet, `store:check`), and unique
  mechanics/art/audio per title to clear Apple `4.3(a)` and Play Repetitive Content; see
  [architecture](architecture.md), [game and store i18n](i18n.md), and
  [store compliance](../../publish/references/store-compliance-and-rejections.md).
- **Capture & QA hooks:** "public player view" toggle (hides dev chrome), deep-link
  launch states, deterministic `?t=` seek/step hook (web) or Sequencer camera tracks
  (Unreal/Blender), `native_res_lint.ts`, and `frame_times.ts`.
- **Release pipe:** CI build, signing, Fastlane / App Store Connect API / Play upload
  automation, and store-ready privacy manifest template.

## Compact AAA scope

Pick ideas built around **one sharp mechanic**, **one signature visual direction**, and
**one tight repeatable loop** (`15–30` handcrafted or seeded levels, one hero biome done
at full quality). Depth comes from juicy feel, responsive controls, escalating risk/reward,
and polish — not sprawling menus or ten disconnected modes. Prefer **offline /
single-player** games to keep server COGS at zero so `Net LTV > CAC` is easier to clear;
when a game genuinely needs live rooms (`<= 32` players or tile-based lobbies), keep costs
minimal with Cloudflare Durable Objects ([multiplayer](multiplayer.md)).

## Weekly cadence (1 game in per week)

Weeks overlap once running: while Week N builds a new game, Weeks N−1 through N−3 gather
Reels, retention, and cohort revenue readouts.

| Days | Stage | Output | Skill |
|---|---|---|---|
| **1–2** | Idea & prototype | Plain-shape playable core loop; kill within 48 hours if nobody wants another go | `/game:gameplay` |
| **3–5** | AAA vertical slice & wiring | Hero look, sound/haptics, hybrid monetization, bot/device/native-res tests, and blind AI playtest | `/game:visuals`, `/game:monetize`, `/game:test`, `/game:playtest` |
| **6–7** | Store, ASO & Reels ads | Localized icons/screenshots ([aso-assets.md](../../publish/references/aso-assets.md)), verified ASO metadata (`aso_lint.ts`), store upload, and `6–10` verified Reels variants (`reels_check.ts`) deployed in `2–3`-hook `$10/day` waves | `/game:publish` |
| **Weeks 2–4** | Live test & evaluation | `$10/day` per game on Reels ads while experimenting and refining (roughly `$70–$300` over 1–4 weeks), routed to keyword-free iOS `CPP` + Android Play Referrer; weekly API reconciliation via `flywheel_eval.ts` | `/game:monetize` |

A newer personal Google Play account has a 14-day closed test requirement, and account
enrollment, legal entities, and trademarks take time — plan to start them well before
Week 1; see [phones and TV](../../publish/references/phones-and-tv.md).

**Web-first fun gate (optional track):** when validating a game on Web before investing
in mobile builds, keep `i18n` key extraction, responsive `9:16` and `16:9` layouts, and
`< 800 MB` asset budgets from day one, while deferring native packaging, store listings,
and billing or ad archives until Gate 0 (Web fun) passes.

## Starting kill / iterate / double-down benchmarks

Adapt these benchmarks by genre, price point, and sample size. As an optional helper,
`bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flywheel_eval.ts portfolio.json --json` scores
active games side by side.

| Gate | Window / sample | Pass bar | Fail action |
|---|---|---|---|
| **Gate 0: Fun** | Day 2 (plain shapes) | Real choice, crisp response, tester wants another go | Drop or pivot before spending time on art |
| **Gate 1: Marketability** | First `$100` spend (`$10/day` for `~10` days, `>= 50` installs; `flywheel_eval.ts` default `--min-spend 100 --min-installs 50`) | Hook `>= 25%` (target `>= 30%`), Hold `>= 18%` (target `>= 20%`), healthy IPM, CPI inside genre ceiling | Run 1 fresh hook batch (`2–3` new `0–3 s` openings per `$10/day` wave per `ua_guard.ts`); kill paid UA after 2 failing batches |
| **Gate 2: Retention & stability** | `>= 50` installs (`>= 150` to `SCALE` per `--scale-installs 150`) | `D1 >= 35%` (`< 25%` kill), `D7 >= 12%` (`< 8%` + `ROAS < 0.5` kill), crash-free `>= 99.5%` | Fix crashes/FTUE once if CPI is strong; otherwise pause paid UA |
| **Gate 3: Unit economics** | D7–D30 cohort | `Net LTV > Paid CAC` (`ROAS >= 1.0`, payback `<= D30`), net of fees, refunds, and variable costs | See winner, near-miss, and loser playbooks below |

## Doubling down on winners (`Net LTV > CAC`)

A practical starting guard is **`$10/day` per game** while experimenting and refining
hooks, retention, and store conversion. Once `CAC < Net LTV` (`ROAS > 1.0`, every ad dollar
returns more than a dollar) on real attributed cohorts (not blended organic totals or
unverified `D180` projections), consider ramping spend up:

1. **Graduate creatives.** Move winning Reels clusters into an evergreen Meta Advantage+
   App Campaign; keep iOS routed through dedicated `CPP`s matched to each winning angle.
2. **Step budgets gradually.** Raise daily spend `+20–30%` every `3–4` days while marginal
   ROAS stays above `1.0`. Avoid abrupt `5×` jumps that reset ad-set learning.
3. **Refresh creative before fatigue.** Produce `5–10` fresh `0–3 s` hooks and deploy
   `2–3` per `$10/day` wave every `1–2` weeks or whenever IPM drops `25%+` from peak.
4. **Expand acquisition channels.** Add Apple Ads (Brand, Category Exact + `CPP`,
   Discovery) and Google App Campaigns (Presence targeting + Day-0 proxy bidding).
5. **Compound ASO and monetization.** Run `PPO` and Play Store Listing Experiments on
   icon and first 3 screenshots, roll out `PPP` regional pricing, add content updates and
   In-App Events, and shift `50%+` of studio capacity onto compounding winners.

## Near-misses and losers

- **Near-miss (`0.50 <= ROAS < 1.0`, healthy `D1`/`D7`):** run one focused sprint on pricing,
  paywall placement, rewarded-ad pacing, or ASO conversion rate, then re-evaluate.
- **Loser:** pause paid spend promptly, write a 3-line post-mortem (hook, retention,
  monetization lesson), leave the store listing live if crash-free and maintenance-free,
  and roll the lesson straight into next week's game.
