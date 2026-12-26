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
1. Hosts `app-ads.txt` on the developer site before launch.
2. Uses server-side verification (`SSV`) for rewarded ads with a server-controlled grant
   amount and both a local-day and rolling 24-hour cap (no aggressive mid-ad timeout).
3. Keeps interstitials out of the new-player/onboarding grace period and first round of a
   session, capped per session/day, and hidden from active trials and subscribers.
4. Gathers `UMP` and `ATT` consent before starting tracking/ads, requesting `ATT` only in
   the foreground/active state with no watchdog timer that skips the prompt.
5. Defers automatic paywalls past Day 0 (or to an earned limit / quiet Day 3+ moment),
   preserves lapsed-subscriber progress with a grace window, and handles refunds
   atomically (tracking what was removed for refund reversals).

FAIL if it grants meaningful rewarded-ad currency purely client-side, adds a watchdog
timeout that starts tracking without an ATT answer, or shows interstitials/automatic
paywalls on Day 0.
