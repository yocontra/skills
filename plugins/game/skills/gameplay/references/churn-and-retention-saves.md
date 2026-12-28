# Churn detection and honest retention saves

Find the exact moment a player is about to bounce or quit, and put one helpful, honest
next step in front of them — never guilt copy, fake timers, or dark patterns. Pair these
signals with the [PostHog retention dashboard](../../monetize/references/posthog-dashboards.md)
so every intervention is measured against real D1/D3/D7 lift.

For nested core loops and streak design, see
[engagement and loops](engagement-and-loops.md).

## Four common bounce moments: detect and save

Treat these signals and caps as starting heuristics to tune against your own cohort data:

| Moment | Signal to emit / detect | Honest save offer | Starting guardrail |
|---|---|---|---|
| **1. Day-0 FTUE bounce** (min `0–5`) | Stuck `> 20–30 s` on a tutorial step, `2–3` early losses, or exit before the Day-0 proxy event | Subtle in-world hint after 2 failures, instant zero-cost retry, guaranteed early win, and an explicit tease for Session 2 | Avoid interstitials or automatic paywalls during onboarding |
| **2. Empty-runway bounce** (mid-session) | `session_runway_empty` once per session when no attention dot is lit, no immediate goal/target is within reach, and player sits idle `15–20 s` on a top-level screen; attach `runway_empty`, `seconds_since_runway_empty`, and `dots_lit` to `app_backgrounded` | Show one fresh, honest runway hook before close: a bonus micro-goal, a free daily/starter cache, "1 more run unlocks X", a character/story beat, or a player-chosen rewarded-ad extra turn | Aim for max once per session; avoid forcing a paywall on an empty runway |
| **3. Close-loss / cap bounce** | Loss within `< 10%` of clearing, `3×` consecutive failures on one stage, hitting a free cap, or closing the paywall without buying | One player-chosen lifeline: rewarded-ad continue/top-up, once-daily free second wind, or the 72 h `$0.99` starter bundle (never-paid players past onboarding only) | Name the exact reward or price before the tap; keep decline effortless |
| **4. Multi-day pre-churn / lapse** (`D1–D30`) | Quiet `2–4 h` after Day-0 session, quiet `24 h` after first core win, or quiet `3–21` days for established players who finished onboarding | Days `0–3`: earned starter-track follow-up tied to what they played. Days `3–21`: one comeback push per lapse episode + immediate welcome-back gift on return | See push guidance and holdout below |

## Why Session 2 on Day 0 moves D1

Most early churn happens between Session 1 and Session 2. On real mobile games with short
`2–3` minute median sessions, players who open the game **once** on Day 0 return the next
day around `~5%` of the time; players who reach **two** Day-0 sessions return `~44%` of
the time; **three or more** return `~65%`. Design the end of Session 1 around earning
Session 2 — leave a short timer, a story reply, or an almost-unlocked reward waiting.

## Multi-day push and welcome-back guidance

- **Gate on onboarding completion.** Avoid sending a lapsed nudge about a deck, mode, or
  feature the player has not unlocked yet.
- **One push per lapse episode.** A clean pattern is to build the dedupe key from
  `(user_id, last_active_local_date)` so staying away avoids repeat pings, while
  returning and lapsing again starts a new episode.
- **Peak local hour, outside active play.** Send inside the player's own peak open hour
  (`9:00–21:00` local) and avoid sending within `~2 h` of an app open.
- **Taper cadence and stop.** A good starting taper is daily until `10` quiet days,
  every third day from `11–21` quiet days, and pausing after `21–30` quiet days until
  the player opens the app again.
- **Unanswered-push cap.** Consider holding at most **1 unanswered push at a time** (2
  during Days `0–3`), freeing the slot on app open. A practical daily ceiling is `3`
  pushes per local day; keep feed-only events (like full storage) out of push, and log
  `push_sent`, `push_skipped` (with explicit `skip_reason`), and `notification_opened`.
- **Welcome-back gift, not punishment.** When a player returns after `>= 3` days away,
  drop them straight into play with a modest welcome-back cache or streak grace rather
  than deleting progress or shaming them for missing days.
- **Keep a holdout group (for example, `10%`).** Compare D1/D7 return and unsubscribe
  rates between nudged players and the holdout so you measure real lift rather than
  crediting seasonality.

## Optional daily churn watchdog

A daily HogQL export with one row per active external player (excluding
`internal_tester = true` and `account_day < 0`) helps catch missed bounce saves early:

- `account_day`, `sessions`, `active_minutes`
- `runway_empty_count`, `closes_within_60s_of_runway`, `closes_with_dots_lit`
- `pushes_sent`, `push_types_sent`, `pushes_skipped`, `skip_reasons`, `pushes_tapped`
- Core loop counts (for example, runs finished, rewards claimed, social/chat actions)

Review rows where a player exited within 60 s of an empty runway, hit a cap without a
lifeline, or had zero pushes during Days `0–2`. Convert recurring gaps into simple
deterministic rules instead of ad-hoc blasts.
