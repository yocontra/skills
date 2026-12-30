# Unit economics evaluation (cross-service LTV vs CAC)

Decide which games and ad creatives to kill, fix, or scale by reconciling revenue and
spend sources into cohort-level net economics rather than blended dashboard totals or raw
install counts. Treat the sample sizes, spend minimums, and verdict cutoffs below as
starting defaults to calibrate against your genre CPI and retention curve.

For pricing, trials, and pack design, see [pricing](pricing.md). For AdMob setup and
`ILRD`, see [ads and consent](ads.md). For end-to-end attribution wiring and PostHog
dashboards, see [attribution wiring](attribution-wiring.md) and
[PostHog dashboards](posthog-dashboards.md). For general measurement traps, see
[measurement](measurement.md).

## 5-source reconciliation stack

| Service | API / feed | Pull these fields | Join key |
|---|---|---|---|
| **Meta Marketing API** (+ Apple Ads / Google Ads) | `/{ad_account_id}/insights` (campaign / ad set / ad) | `spend`, `impressions`, 3-sec views, `thruplays`, `outbound_clicks`, installs | `(date, campaign_id, ad_id, country)` |
| **RevenueCat REST API v2 / Webhooks** | `INITIAL_PURCHASE`, `RENEWAL`, `CANCELLATION`, `REFUND` webhooks + subscriber/cohort API | Gross & net IAP/sub revenue after store fees, taxes, refunds, and reversals | `(app_user_id, install_date, campaign/attribute)` |
| **AdMob Reporting API + ILRD** | AdMob Mediation/Network report + client `PAID` events (`revenueMicros`, `precision`, `network`, `impressionId`) | Cohort ad revenue reconciled against AdMob daily payout totals | `(app_user_id, date, ad_unit, country)` |
| **App Store Connect & Google Play** | ASC Analytics Reports API (latest instance, Total report) + Play Install Referrer (`utm_content`) | Zero-ATT iOS Meta `CPP` downloads, paying users, proceeds; Android encrypted campaign payload | `(date, cpp_id / utm_content, country)` |
| **PostHog Query API (HogQL)** | Client-emitted events only (exclude bots, reviewers, testers) | New accounts, FTUE completion, Day-0 proxy event, D1/D7/D30 retention, crash-free rate | `(distinct_id, install_date, source, app_version)` |

Reconcile client-side AdMob `ILRD` against AdMob Reporting API totals weekly; if drift
exceeds `~10%`, flag missing `PAID` listener wiring before trusting campaign-level ad LTV.
Avoid judging a paid campaign using unsegmented blended daily AdMob revenue — organic
players will mask unprofitable paid traffic.

## Exact net unit economics formulas

Compute per `(game, channel, campaign, country, install_cohort)`:

- **Net IAP/Sub Revenue (`Dx`):** `gross_iap_sub(Dx) × (1 - store_fee_rate) - refunds(Dx)`
  (or use RevenueCat net proceeds directly; typically `0.15` fee rate on Small Business
  tiers, `0.30` above threshold).
- **Net Cohort Revenue (`Dx`):** `Net IAP/Sub(Dx) + AdMob ILRD(Dx) - Variable Infra/AI Cost(Dx)`.
  Include server compute, LLM, TTS, image generation, and bandwidth costs per cohort.
- **Net Cohort LTV (`Dx`):** `Net Cohort Revenue(Dx) / Attributed New Installs`.
- **Paid CAC (`eCPI`):** `Paid Ad Spend / Attributed New Installs`. Also track
  **Blended CAC** (`Paid Ad Spend / Total New Installs`) separately to quantify organic
  ASO lift — avoid using Blended CAC alone to justify scaling a losing paid ad set.
- **ROAS (`Dx`):** `Net Cohort Revenue(Dx) / Paid Ad Spend` (equivalently
  `Net LTV(Dx) / Paid CAC`).
- **Payback Day:** first day where cumulative `Net LTV(Dx) >= Paid CAC`. Target
  `<= D30` for indie cash efficiency (`<= D7–D14` for rapid hybrid-casual compounding).
- **Conservative `pLTV`:** only extrapolate from measured `D7–D14` retention decay with
  an explicit conservative multiplier. Avoid scaling live budgets aggressively on
  unverified `D180` projections.

## Optional evaluator helpers

As optional helpers, build a reconciled snapshot from raw service exports with
`reconcile_snapshot.ts` (deduplicates ASC downloads, flags `ILRD` vs AdMob Reporting
drift `> 10%`, and keeps `cohortAgeDays` so immature cohorts are not killed prematurely),
then score it with `flywheel_eval.ts`:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reconcile_snapshot.ts --bundle raw-exports.json \
  --out snapshot.json --json
# Or pull read-only metrics directly from Meta, PostHog, and RevenueCat APIs:
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reconcile_snapshot.ts --live portfolio.json \
  --days 14 --out snapshot.json --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flywheel_eval.ts snapshot.json --json
```

`--live` honors `META_ACCESS_TOKEN`, `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_HOST` /
`POSTHOG_API_HOST`, and `REVENUECAT_API_KEY` (missing keys degrade cleanly to warnings;
add `--offline` to validate config and merge `overrides` without network calls).

Each entry supports: `name`, `spend`, `impressions`, `views3s`, `thruplays`, `clicks`,
`installs` (paid attributed), `totalInstalls` (optional), `d1Retention`, `d7Retention`,
`d30Retention`, `grossIapRevenue` (or `netIapRevenue`), `storeFeeRate` (default `0.15`),
`refunds`, `adRevenue`, `variableCost`, `crashFreeRate`, `creativeBatchesTested`, and
`targetCpiCeiling`.

Pass `--min-spend <usd>` (default `100`, ~10 days at `$10/day`), `--min-installs <n>`
(default `50`), `--scale-installs <n>` (default `150`), or `--require-winner` in automated
checks if you want exit code `1` when no game meets the `SCALE` bar. Immature cohorts
with `cohortAgeDays < 7` and no `projectedLtvMultiplier` return `HOLD_NEED_DATA`.

## Starting verdict benchmarks and actions

| Verdict | Condition | Next action |
|---|---|---|
| `SCALE` | `Net LTV > Paid CAC` (`ROAS >= 1.0`), `D1 >= 35%`, `D7 >= 12%`, `crashFree >= 99.5%`, `>= 150` installs (`--scale-installs 150`) | Graduate winning Reels into Meta Advantage+ App Campaigns, expand to Apple Ads / Google, raise budget `+20–30%` every `3–4` days while marginal ROAS holds |
| `ITERATE_MONETIZE` | Healthy retention (`D1 >= 35%`, `D7 >= 12%`), Hook `>= 25%`, Hold `>= 18%`, `0.5 <= ROAS < 1.0` | Run one focused pricing, paywall, rewarded-ad, or ASO CRO sprint before scaling or killing |
| `ITERATE_GAME` | `crashFree < 99.5%`, `D1 < 35%`, or `D7 < 12%` | Fix crashes/FTUE/core pacing first; pause scaling spend until retention crosses threshold |
| `ITERATE_CREATIVE` | `Hook Rate < 25%` or `Hold Rate < 18%` with `< 2` creative batches tested | Test a fresh batch of `2–3` opening hooks per `$10/day` wave (target `>= 30%` Hook / `>= 20%` Hold) before judging the game itself |
| `HOLD_NEED_DATA` | `< $100` spend (`--min-spend 100`, ~`10` days at `$10/day`) or `< 50` installs (`--min-installs 50`) | Keep the `$10/day` test running (unless crashing or failing early hook checks) until sample matures |
| `KILL` | `>= 2` failed creative batches with broken CPI/`ROAS < 0.35`, or `D1 < 25%`, or `ROAS < 0.5` with `D7 < 8%` | Pause paid spend, write a 3-line post-mortem, leave stable organic listing live, move budget to next game |

## Automation and owner spend boundary

Agents pull and reconcile the five APIs, run `flywheel_eval.ts`, flag crash/FTUE
regressions immediately, and generate a ranked portfolio table with concrete pause or
scale recommendations. Changing live daily ad budgets or flipping live campaign states
via Meta, Google, or Apple APIs follows explicit owner-approved caps or the owner's word.
