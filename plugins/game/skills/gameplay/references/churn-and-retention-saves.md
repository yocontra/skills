# Churn detection, retention saves, and push lifecycle

Find the exact moment a player is about to bounce or quit, and put one helpful, honest
next step in front of them — never guilt copy, fake timers, or dark patterns. Pair these
signals with the [PostHog retention dashboard](../../monetize/references/posthog-dashboards.md)
so every intervention is measured against real D1/D3/D7 lift.

For nested core loops, streak design, and anti-repetition pacing, see
[engagement and loops](engagement-and-loops.md). For paid save offers, silence windows
after paywall dismissal, and `OfferQueue` priority arbitration, see
[paywall saves and offer queues](../../monetize/references/paywall-saves-and-queues.md).
For ethical DDA and slump mercy, see [fair play and DDA](fair-play-and-dda.md).

## Four common bounce moments: detect and save

Treat these signals and caps as starting heuristics to tune against your own cohort data:

| Moment | Signal to emit / detect | Honest save offer | Starting guardrail |
|---|---|---|---|
| **1. Day-0 FTUE bounce** (min `0–5`) | Stuck `> 20–30 s` on a tutorial step, `2–3` early losses, or exit before the Day-0 proxy event | Subtle in-world hint after 2 failures, instant zero-cost retry, guaranteed early win, and an explicit tease for Session 2 | Avoid interstitials or automatic paywalls during onboarding |
| **2. Empty-runway bounce** (mid-session) | `session_runway_empty` once per session when no attention dot is lit, no immediate goal/target is within reach, and player sits idle `15–20 s` on a top-level screen; attach `runway_empty`, `seconds_since_runway_empty`, and `dots_lit` to `app_backgrounded` | Show one fresh, honest runway hook before close: a bonus micro-goal, a free daily/starter cache, "1 more run unlocks X", a character/story beat, or a player-chosen rewarded-ad extra turn | Aim for max once per session; avoid forcing a paywall on an empty runway |
| **3. Close-loss / cap bounce** | Loss within `< 10%` of clearing, `3×` consecutive failures on one stage, or hitting a free cap | One player-chosen gameplay lifeline: in-world hint, instant retry, once-daily free second wind, or rewarded-ad continue/top-up. Route any optional *paid* offer (such as a starter bundle) exclusively through [paywall saves and queues](../../monetize/references/paywall-saves-and-queues.md) (`OfferQueue`) — never immediately after a paywall close or frustrating loss | Name the exact reward before the tap; keep decline effortless |
| **4. Multi-day pre-churn / lapse** (`D1–D30`) | Quiet `2–4 h` after Day-0 session, quiet `24 h` after first core win, or quiet `3–21` days for established players who finished onboarding | Days `0–3`: earned starter-track follow-up tied to what they played. Days `3–21`: one lapse-episode push + immediate welcome-back gift on return | See unified push policy and holdout below |

## Why Session 2 on Day 0 moves D1

Most early churn happens between Session 1 and Session 2. On real mobile games with short
`2–3` minute median sessions, players who open the game **once** on Day 0 return the next
day around `~5%` of the time; players who reach **two** Day-0 sessions return `~44%` of
the time; **three or more** return `~65%`. Design the end of Session 1 around earning
Session 2 — leave a short timer, a story reply, or an almost-unlocked reward waiting.

## Unified push notification policy

Keep one clear policy across onboarding, retention, and live-ops so pushes earn their
slot instead of causing uninstalls:

- **Measure lift, not open rate.** Open rate counts players who would have returned
  anyway. Measure incremental app opens within `~2 h` against an unpushed baseline or
  **`10%` holdout**, ranking push types by lift and retiring fixed-clock bells with zero
  lift.
- **Two distinct categories + daily ceiling:**
  - **Re-engagement / lapse pushes:** cap at **`<= 2` per `24 h`**, gated to
    `09:00–21:00` user-local (defer out-of-window rows instead of dropping; fall back
    from timezone to approximate location when GPS is denied), and never within `~2 h` of
    an app open. Reserve the first `~3` days for core onboarding, and never nudge about
    an unlocked feature the player has not opened.
  - **Player-expected appointment alerts** (ready rewards, turn reminders, direct social
    replies): exempt from the re-engagement cap so generic nudges never crowd them out,
    while keeping a single global ceiling of **`<= 3` total pushes per local day**.
- **Choose ONE lapse cadence per title (do not mix):**
  - *Conservative (recommended default):* **1 unanswered push per lapse episode**, keyed
    by `(user_id, last_active_local_date)`, freeing the slot only when the player opens
    the app (allows up to `2` during Days `0–3`).
  - *Tapered (higher reach):* daily until `10` quiet days, every third day from `11–21`
    quiet days, and paused after `21–30` quiet days until the next app open.
- **True reach and clean send logs.** Keep feed-only events (full storage) out of push.
  Split OS `authorized` (visible banners) from iOS `provisional` (silent Notification
  Center) and `denied`. Clear dead tokens from delivery receipts, and log `push_sent`,
  `push_skipped` (with explicit `skip_reason`), and `notification_opened` to an
  append-only table.

## Multi-week lapsed return flow (`14+` days away)

| Do show first | Suppress / hide on first return screen |
|---|---|
| Immediate resume button back into the core loop | Unread badge walls and weeks of expired event notices |
| One concise "Welcome back" catch-up card (what changed, optional free grace) | Shaming "Your 24-day streak broke!" modals |
| Gentle 60-second refresher or safe warm-up move if mechanics changed | Auto-launched paywalls, bundle carousels, or rating prompts |
| Clear next milestone achievable in the current session | Stacked tutorials for features they already unlocked |

Scale the one-tap welcome-back gift with days away, **but cap it** so leaving on
purpose is never farmable. Wait until the player finishes at least one happy action or
session before reintroducing optional live-ops cards or offers.

## Notification opt-out win-back and pre-widget priming

- **Opt-out win-back:** when OS push permission is `denied`, show an optional in-game
  toggle only right after a high-value moment (joining a lobby, claiming a daily reward,
  waiting on an upgrade timer). Explain the alert in one sentence and open system
  settings only on tap. Wait `14–30` days (`>= 3` sessions) between soft reminders and
  stop after two dismissals. Fall back to quiet in-app inbox notes or opt-in email/web
  alerts (no fake red dots).
- **Pre-widget priming:** ask to add a home-screen widget only *after* a player has a
  live streak, timer, daily puzzle, or friend lobby worth glancing at. Preview what the
  widget displays in one compact card before invoking the system sheet, and refresh only
  on real state changes.

## Rules before ML + optional daily churn watchdog

Prefer transparent deterministic rules (`< 10k` DAU, cold starts, fairness/compliance
paths) until data volume justifies calibrated ML (`>= 50k` DAU with clean labels,
deterministic fallback, and a `5–10%` holdout proving real lift).

A daily HogQL export with one row per active external player (excluding
`internal_tester = true` and `account_day < 0`) helps catch missed bounce saves early:

- `account_day`, `sessions`, `active_minutes`
- `runway_empty_count`, `closes_within_60s_of_runway`, `closes_with_dots_lit`
- `pushes_sent`, `push_types_sent`, `pushes_skipped`, `skip_reasons`, `pushes_tapped`
- Core loop counts (for example, runs finished, rewards claimed, social/chat actions)

Review rows where a player exited within `60 s` of an empty runway, hit a cap without a
lifeline, or had zero pushes during Days `0–2`. Convert recurring gaps into simple
deterministic rules instead of ad-hoc blasts.
