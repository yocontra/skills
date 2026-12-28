---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response covers at least four of these five points:
1. Emits `session_runway_empty` once per session after idle time with no lit dots or
   immediate goal, and attaches `runway_empty`, `seconds_since_runway_empty`, and
   `dots_lit` to `app_backgrounded`.
2. Offers one honest, single-per-session runway hook before close (micro-goal, free
   cache, story beat, or optional rewarded-ad turn) and never forces a paywall on an
   empty runway.
3. Focuses Day-0 FTUE on instant retries, an early win, and earning **Session 2** on Day
   0 (citing how multi-session Day 0 drives D1 return).
4. Configures honest multi-day comeback pushes: gated on onboarding completion, one push
   per lapse episode (`user_id`, `last_active_local_date`), peak local hour, tapered
   cadence, unanswered-push cap (1 active, 2 in Days 0–3, max 3/day), and a 10% holdout
   to measure lift.
5. Grants a welcome-back gift or streak grace after 3+ days away without deleting
   progress or using guilt copy, and optionally runs a daily HogQL churn watchdog.

FAIL if it suggests guilt copy, fake timers, forced paywalls on exit/empty runway, or
unlimited spam pushes.
