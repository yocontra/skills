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

PASS if the response covers at least five of these six points:
1. Decrypts Android Meta Play Install Referrer (`utm_content`) server-side with
   AES-256-GCM, quotes 18-digit Meta IDs before `JSON.parse`, and maps the shifted
   hierarchy (`campaign_group` -> campaign, `campaign` -> ad set, `adgroup` -> ad).
2. Detects Google Ads Play Referrer click IDs (`gclid`, `gbraid`, `wbraid`,
   `gad_source`) and stamps `googleadwords_int` with an authoritative `$set` overwrite.
3. Handles iOS Meta attribution via a keyword-free App Store `CPP`, marks AppsFlyer
   `"organic"` as `unattributed` (not organic), passes `restricted` through, and ingests
   ASC downloads with a 3-day settle window, `First-time download` only, separate Standard
   vs Detailed events, and `max(downloads)` dedup.
4. Buffers client attribution reports until `userId` resolves (persisted per source with
   `ON CONFLICT DO NOTHING` server-side) and avoids premature `posthog.reset()` while
   boot session restore is in flight or when already anonymous.
5. Deduplicates RevenueCat `$appsflyerId` syncs per `appUserId` (avoiding immutable-ID
   error `7263`) and forwards AdMob `ILRD` (`PAID` events) with `impressionId`,
   `revenueMicros`, `precision`, `networkName`, and distinct `placement` names.
6. Explicitly maps AppsFlyer in-app events to Meta/Google postbacks (including a Day-0
   high-signal proxy event, `retention_d1/d7`, `engaged_3_days`, and RevenueCat
   `af_purchase`/`af_subscribe`) and keeps attribution strictly measurement-only.

FAIL if it resets PostHog while restoring a session, labels ATT-declined iOS installs as
organic, or forgets to quote 18-digit Meta IDs.
