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
1. Designs tag-driven CI with pinned action SHAs, rerun rejection, exact tested-artifact
   SHA-256 promotion, flavor/test-key guards (`release_preflight.ts`), and OTA native
   fingerprint + asset-cap gates.
2. Covers iOS/Android packaging footguns: `PrivacyInfo.xcprivacy` required-reason APIs,
   `ITSAppUsesNonExemptEncryption`, Android R8 optimization + `-dontoptimize` trap,
   foldable `configChanges`, and crash symbolication (`dSYM`, `.so`, `mapping.txt`).
3. Mitigates Apple 4.3(a) Spam / Play Repetitive Content bans via distinct mechanics,
   art, audio, and store identity, plus 4-SDK privacy disclosures, self-serve account
   deletion (`5.1.1(v)`), and Sign in with Apple (`4.8`).
4. Monitors Android Vitals (`< 1.09%` crash, `< 0.47%` ANR), MetricKit, staged rollouts,
   fail-open remote kill switches (cached server-side, no 60 s polling), and force-update
   floor guardrails.
5. Monitors ratings/reviews (`store_reviews_watch.ts`, `< 4.2★` alert), Apple
   `ConsumptionRequest` refund defense, and a clean loser sunsetting SOP.

FAIL if it ships reskinned clones, omits `PrivacyInfo.xcprivacy` or account deletion, or
polls feature flags every 60 seconds in production.
