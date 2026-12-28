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
1. Designs a hybrid-casual offer stack beyond SaaS subscriptions (one-time Remove Ads
   keeping rewarded ads, 72 h Starter Bundle, Season/Battle Pass, Piggy Bank, clean
   4-tier packs).
2. Models soft vs hard currency sources and sinks with PostHog balance `p50`/`p90`,
   sink-to-source ratio (`~0.7–1.0`), and first-pinch monitoring after onboarding.
3. Plans single-network AdMob for validation transitioning to bidding mediation (MAX /
   LevelPlay / AdMob Mediation) once a winner scales (`$100–$300/day` ad rev or `5–10k`
   DAU).
4. Syncs full `SKAdNetworkItems` IDs (~`45–50+`) in iOS `Info.plist` so iOS eCPM is not
   silently depressed, and guards against AdMob ad-serving limits (test IDs in dev,
   gradual UA ramps, post-interstitial tap grace, CTR spike monitoring).
5. Notes creative isolation (`2–3` hooks per `$10/day` ad set, `ua_guard.ts`) or cohort-age
   maturity when reconciling ad + IAP revenue (`reconcile_snapshot.ts` / `flywheel_eval.ts`).

FAIL if it recommends only SaaS subscriptions for a compact casual game, omits
`SKAdNetworkItems`, or tests live ads in development builds.
