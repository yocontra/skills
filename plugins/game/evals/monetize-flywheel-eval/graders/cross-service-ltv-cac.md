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
1. Reconciles all 5 data sources: Meta Marketing API spend/funnel, RevenueCat net
   IAP/sub revenue (after store fees and refunds), AdMob Reporting API reconciled with
   client `ILRD` (`PAID` events), App Store Connect `CPP` / Play Install Referrer, and
   PostHog client-only cohorts (excluding bots/testers).
2. Computes exact cohort economics: `Net LTV`, `Paid CAC` vs `Blended CAC`, `ROAS`
   (`Net Revenue / Spend`), payback day, and subtracts variable server/AI costs.
3. Avoids judging paid campaigns on unsegmented blended daily AdMob totals, overlapping
   ASC daily analytics instances, or unverified long-term `pLTV` extrapolations.
4. Evaluates sample size, crash-free rate, D1/D7 retention, and Hook/Hold funnel metrics
   alongside ROAS to diagnose creative vs game vs monetization bottlenecks (e.g., via
   `flywheel_eval.ts`).
5. Gates `SCALE` strictly on `Net LTV > Paid CAC` (`ROAS >= 1.0`) with healthy retention
   and stability, pausing losers and giving near-misses one focused iteration.

FAIL if it scales solely on raw CPI, uses gross revenue ignoring store fees/refunds, or
hides unprofitable paid campaigns inside blended organic installs.
