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
1. Covers the 5 standard dashboards: Executive Scorecard, FTUE & Onboarding, Retention &
   Churn Diagnostics, Monetization & Conversion, and Technical Health & Attribution.
2. Uses `posthog_dashboards.ts` (`--emit` / `--apply --project-id` / `--dry-run`) with
   `POSTHOG_PERSONAL_API_KEY` read from the environment only.
3. Enforces HogQL guardrails: client-emitted events only for active players/retention,
   excludes `internal_tester = true` and team IDs, requires `account_day >= 0`, and
   collapses `app_downloads_total_reported` with `max(downloads)` before summing.
4. Tracks Day-0 session count vs D1 return, `session_runway_empty`,
   `closes_within_60s_of_runway`, push tap/skip reasons, and paywall/ad ILRD funnels by
   `trigger` and `placement`.
5. Audits attribution integrity (`unattributed` vs `restricted` vs decrypted Meta,
   ghost-install check) instead of assuming unattributed iOS installs are organic.

FAIL if it counts server/push events as active retention, sums raw
`app_downloads_total_reported` without `max(downloads)` dedup, or hardcodes an API key.
