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

PASS if the response covers at least five of these points:
1. Enforces **live account read-back proof** (never ticks a box from code/config alone),
   including 30-day live PostHog events from a store build (`ad_revenue`, `ad_load_failed`,
   `purchase`, `install_attribution_received`, `first_play`, `app_downloads_total_reported`).
2. Uses `service_check.ts` for read-only multi-game API checks (and notes browser-only
   services under the Tier 1/2/3 ladder without echoing secret keys).
3. Catches Play `/oneTimeProducts` (not deprecated `/inappproducts`), Play App Signing
   SHA-1 (not upload key) for Play Games OAuth and Meta key hash, and visible-text HTML
   homepage for Google OAuth brand verification.
4. Catches RevenueCat Google permissions (`View financial data` + `Manage orders and
   subscriptions`) plus per-game Pub/Sub RTDN, and Apple IAP review screenshots leaving
   `MISSING_METADATA`.
5. Calls out ASC `ONGOING` `analyticsReportRequests` on day one plus daily
   `asc_downloads_ingest.ts`.
6. Requires choosing **exactly one** RevenueCat/AppsFlyer purchase-reporting variant
   (Variant A S2S vs Variant B `$appsflyerId = null` disabled) and AppsFlyer Meta
   Install Referrer Decryption Key + SKAN login for serverless Android/iOS attribution.

FAIL if it suggests embedding Meta's decryption key in the client binary, printing
secret keys in logs/chat, or trusting code existence as proof.
