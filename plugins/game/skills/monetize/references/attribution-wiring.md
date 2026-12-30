# End-to-end attribution wiring (Meta Ad -> Store -> PostHog)

This reference architecture shows how to wire each leg of the attribution chain once so
retention, payers, and ad revenue join back to the exact campaign, ad set, and ad that
drove the install. Adapt service names to your own analytics and MMP stack. Keep
attribution measurement-only (per ad-network license terms): it feeds analytics and
cohort joins, not player gating, targeting, or messaging.

For dashboards built on top of these properties, see
[PostHog dashboards](posthog-dashboards.md). For unit economics math, see
[unit economics evaluation](unit-economics-eval.md). For general measurement traps, see
[measurement](measurement.md).

## Contents

- [End-to-end signal map](#end-to-end-signal-map)
- [Leg 1 — Android Meta Install Referrer (AES-256-GCM)](#leg-1-android-meta-install-referrer-aes-256-gcm)
- [Leg 2 — Android Google Ads Play Install Referrer](#leg-2-android-google-ads-play-install-referrer)
- [Leg 3 — iOS Meta attribution (CPP, AppsFlyer, and ASC ingest)](#leg-3-ios-meta-attribution-cpp-appsflyer-and-asc-ingest)
- [Leg 4 — Client boot buffering, PostHog, RevenueCat, AdMob, and postbacks](#leg-4-client-boot-buffering-posthog-revenuecat-admob-and-postbacks)
- [Serverless attribution (games without a backend server)](#serverless-attribution-games-without-a-backend-server)

## End-to-end signal map

```text
Meta / Apple / Google Ad
  ├── Android Meta ───► Play Install Referrer (`utm_content` AES-256-GCM) ─┐
  ├── Android Google ─► Play Install Referrer (`gclid`/`gbraid`/`gad_source`)
  ├── iOS Meta ───────► Keyword-free App Store CPP + AppsFlyer (`restricted`)
  └── iOS/Android MMP ► AppsFlyer `onInstallConversionData` (GCD) ─────────┤
                                                                           ▼
                                              Client boot buffer (waits for userId)
                                                                           │
                                                                           ▼
                                              Server `install_attributions` table
                                              (`ON CONFLICT (user_id, source) DO NOTHING`)
                                                                           │
                    ┌──────────────────────────────────────────────────────┴────────────────────┐
                    ▼                                                                           ▼
     PostHog person (`$set_once` + `utm_*`,                                    RevenueCat (`$appsflyerId` dedup)
     `$set` for authoritative overwrites)                                      + AdMob ILRD (`PAID` lifecycle)
                    ▲                                                                           │
                    │                                                                           ▼
     ASC Analytics Reports ingest                                              Ad-network postbacks (SKAN, Meta,
     (`app_downloads_total_reported`)                                          Google: Day-0 proxy, D1/D7, IAP)
```

## Leg 1 — Android Meta Install Referrer (AES-256-GCM)

When a Meta ad sends a player to Google Play, Play hands the app a verbatim `referrer`
string on first launch. Its `utm_content` carries JSON of the form
`{"source":{"data":"<hex>","nonce":"<hex>"}}` (it may arrive URL-encoded — try raw JSON
first, then `decodeURIComponent`).

1. **Decrypt server-side with AES-256-GCM.** Use the 32-byte hex **Install Referrer
   Decryption Key** from the Meta App Dashboard (`Settings -> Basic -> Android` — fetch
   it via harness browser per
   [browser automation ladder](../../publish/references/browser-automation.md) and write
   directly to secrets without echoing in chat). `nonce`
   is 12 bytes; `data` is ciphertext followed by its trailing 16-byte auth tag. If
   decryption fails or no key is set, return `null` without throwing and still store the
   raw referrer.
2. **Quote 18-digit Meta IDs before `JSON.parse`.** Meta writes `ad_id`, `adgroup_id`,
   `campaign_id`, `campaign_group_id`, and `account_id` as bare JSON numbers past
   `2^53`. Standard `JSON.parse` silently rounds trailing digits (turning `...680249`
   into `...680260`) and breaks every spend join. Quote them in raw text first:

   ```ts
   const QUOTE_ID_NUMBERS =
     /("(?:ad_id|adgroup_id|campaign_id|campaign_group_id|account_id)"\s*:\s*)(-?\d+)(?=\s*[,}])/g
   const parseMetaPlaintext = (text: string) =>
     JSON.parse(text.replace(QUOTE_ID_NUMBERS, '$1"$2"'))
   ```

3. **Map Meta's shifted hierarchy.** Meta names levels one tier lower than generic tools:
   - `campaign_group` -> `campaign` / `campaign_id`
   - `campaign` -> `adset` / `adset_id`
   - `adgroup` -> `ad` / `ad_id`
   Overwrite `utm_campaign` (Meta inserts placeholders like `fb4a` or `ig4a`) with the
   decrypted fields, while keeping `utm_source` (`apps.facebook.com` vs
   `apps.instagram.com`) so you can tell Facebook apart from Instagram.

## Leg 2 — Android Google Ads Play Install Referrer

Google App Campaigns write click IDs (`gclid`, `gbraid`, `wbraid`, or `gad_source`) into
the Play referrer — never `utm_source`. AppsFlyer often answers `"organic"` a few seconds
before Google claims the install.

- Check for `gclid`, `gbraid`, `wbraid`, or `gad_source` in both parsed fields and the
  raw `referrer` query string.
- When present (and not a decrypted Meta payload), stamp
  `media_source = "googleadwords_int"` (matching AppsFlyer's label so one filter covers
  both) and apply an **authoritative `$set` overwrite** in PostHog so an earlier
  `"unattributed"` `$set_once` does not stick.

## Leg 3 — iOS Meta attribution (CPP, AppsFlyer, and ASC ingest)

Without ATT consent on iPhone, no ad network sends user-level campaign fields for most
players. Combine three signals so Meta iOS traffic stays measurable:

1. **AppsFlyer GCD parsing.** Support both SDK 7 flat `onInstallConversionData` payloads
   and SDK 6 `{ type, data }` envelopes. Allow-list only non-PII attribution fields;
   never store or forward advertising IDs.
   - Map AppsFlyer `"organic"` to `media_source: "unattributed"` — not `"organic"` —
     because iOS SKAdNetwork-only paid installs land in that bucket when ATT is declined.
   - Pass `media_source: "restricted"` through as sent. When only **one** Meta iOS ad
     set runs at a time, you may attach a readable bucket label (for example,
     `Meta iPhone, restricted`) while keeping `adset_id` and `utm_*` unset so nothing
     fakes a spend join.
2. **Dedicated keyword-free iOS Custom Product Page (`CPP`).** Route Meta iOS ad sets to
   a dedicated `CPP` (for example, `meta-ios`) that owns zero search keywords. App Store
   Connect then reports Meta iOS downloads, paying users, and proceeds directly with zero
   ATT prompt.
3. **Scheduled App Store Connect downloads ingestion -> PostHog.**
   - Wait **3 settle days** before ingesting: the newest ASC daily rows are partial and
     would stay wrong if cached forever.
   - Sort `ONGOING` report requests ahead of `ONE_TIME_SNAPSHOT` and merge by taking each
     date from the first request that reports it — never sum overlapping requests.
   - Filter to **`First-time download`** rows only (exclude redownloads and updates).
   - Emit two separate aggregate events under one synthetic `distinct_id` (such as
     `asc-analytics`) with `$process_person_profile: false`:
     - `app_downloads_total_reported` from `App Downloads Standard` (`source_type`,
       `page_type`, `territory`, `device`) — use for true download totals.
     - `app_downloads_reported` from `App Downloads Detailed` (adds `source_info` and
       `ct` `campaign`) — Apple drops small buckets (often ~50% of installs), so use only
       for source/campaign splits, never as totals.
   - Slice `report_date` to `.slice(0, 10)` when checking already-ingested dates (PostHog
     returns DateTime strings like `2026-10-28 00:00:00.000000`). Because ClickHouse
     read-after-write dedup is best-effort only, **collapse duplicates in every query
     with `max(downloads)` per `(report_date, bucket dimensions)` before `sum()`**.
   - Run the bundled zero-dependency Bun ingest script directly (or schedule it on a
     daily GitHub Actions cron):
     `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/asc_downloads_ingest.ts --app-id <id> --project-id <id> --dry-run`

## Leg 4 — Client boot buffering, PostHog, RevenueCat, AdMob, and postbacks

- **Session-buffered attribution reporter.** AppsFlyer conversion data and Play Install
  Referrer arrive within ~1 second of launch, before the player's `userId` exists (or
  while offline). Queue reports per `source` in memory, flush once `userId` resolves,
  retry up to `3` times per launch on session changes, persist a per-source delivered
  flag in device storage (wipes on uninstall = naturally per install), and guard
  first-touch immutability server-side via
  `ON CONFLICT (user_id, source) DO NOTHING`.
- **PostHog identity pitfall (ghost installs).** Avoid calling `posthog.reset()` while
  boot session restore is in flight, or when the SDK is already anonymous
  (`distinctId === anonymousId`). Only `reset()` on sign-out or an expired identified
  session. A premature `reset()` orphans `Application Installed` on a ghost person and
  causes the next launch to re-fire it.
- **PostHog `$set_once` and Marketing Analytics join.** Omit `null`/`undefined` fields
  before calling `$set_once` (writing `null` locks the key permanently). For non-organic
  installs with a known source (not `unknown` or `restricted`), mirror
  `media_source -> utm_source` and `campaign_id -> utm_campaign` so PostHog Marketing
  Analytics joins ad spend to cohorts. Use `$set` only for deterministic authoritative
  overwrites (decrypted Meta referrer or Google Ads click IDs). Throttle repeat
  server-side `identify` healing calls to once per 24 h per player.
- **RevenueCat / AppsFlyer single-variant choice (avoid double-counted purchases).**
  Choose **exactly one** wiring variant per game:
  - *Variant A (RevenueCat -> AppsFlyer S2S):* send `$appsflyerId` to RevenueCat and
    enable RevenueCat's AppsFlyer integration. AppsFlyer re-delivers cached conversion
    data on every launch, and RevenueCat treats `$appsflyerId` as immutable (backend
    error `7263`), so persist the last ID sent per RevenueCat `appUserId` and resend
    only on sign-in or reinstall.
  - *Variant B (consent-minimized / direct):* set `$appsflyerId` to `null` in RevenueCat
    on purpose and keep RevenueCat's AppsFlyer integration **disabled** so no purchase
    is counted twice.
- **AdMob `ILRD` forwarding.** Send canonical ad events (`ad_revenue` on `PAID`,
  `ad_load_failed` on load errors, plus `loaded`/`displayed`/`clicked`) to RevenueCat
  and/or PostHog with distinct `placement` names, Google's `impressionId`,
  `revenueMicros`, `currency`, `precision`, and `networkName` so ad revenue stays
  separated by slot and attributable per cohort. (Legacy aliases such as
  `ad_revenue_paid` are accepted by `posthog_dashboards.ts`, but standardize new games on
  the canonical names.)
- **Explicit ad-network postback mapping.** Sending events to AppsFlyer alone does
  not deliver them to Meta or Google. Open the AppsFlyer -> Meta and AppsFlyer -> Google
  integration pages via harness browser (pause only at login/2FA), map each event, save,
  and screenshot read-back verification:
  - `af_tutorial_completion` (onboarding complete)
  - `af_level_achieved` (first core win / starter catch)
  - One **Day-0 high-signal proxy** event reached within 24 h of install (for example,
    a second core-loop completion — sparse `retention_d1` rarely gives networks enough
    daily signal to bid on)
  - `retention_d1`, `retention_d2`, `retention_d3`, `retention_d7`, `retention_d14`,
    `retention_d30`, and `engaged_3_days` (3 distinct install-days active in Week 1)
  - `push_permission_granted` (real OS notification grant only, not iOS provisional)
  - RevenueCat server-to-server `af_purchase` and `af_subscribe`
- **Avoid optimizing Meta on free-trial cancelers.** Bidding solely on `StartTrial`
  trains ad networks to buy users who start and immediately cancel trials. Split or
  suppress `StartTrial` as the primary optimization event once you have enough volume;
  prefer **verified paid conversions** (first renewal / `af_purchase`), delayed CAPI
  postbacks after trial settlement, or value-weighted `pLTV` signals that discount
  high-cancel cohorts.

## Serverless attribution (games without a backend server)

Many mobile games ship with no backend API, no Postgres database, and no
`install_attributions` table. Do not skip attribution or weaken secrets to fit the
server-based diagram above — wire the same chain cleanly without a game server:

1. **Android Meta Install Referrer (no client secret).** Never embed the 32-byte Meta
   AES-256-GCM Install Referrer Decryption Key inside the app binary — anyone can
   extract it. Instead, let **AppsFlyer's active Meta partner integration** decrypt and
   attribute Android Meta installs server-side on AppsFlyer's infrastructure (**owner-only:**
   paste the key from Meta app `App settings > Basic > Android` into
   `AppsFlyer > Partner Integrations > Meta ads > General settings > "Install Referrer Decryption Key"`,
   or Android Meta installs lose campaign data). For iOS SKAN reports, complete
   `AppsFlyer > Meta ads > SKAN tab > Login` with the Meta account owning the ad account
   (**owner-only**), and confirm **"Advanced data sharing"** and **"Advanced matching"**
   match the privacy answers in both stores. Have the client forward only non-secret Play
   referrer fields (`gclid`, `gbraid`, `wbraid`, `gad_source`, `utm_*`) directly to PostHog. If you later need raw Meta referrer
   plaintext without standing up a game server, deploy one tiny stateless edge worker
   (for example, a Cloudflare Worker) that holds only the decryption key.
2. **Client-side idempotency (replaces `install_attributions`).** Persist a per-source
   delivered flag in device storage (`UserDefaults` / `SharedPreferences`, which clears
   automatically on uninstall so reinstalls count cleanly). Emit
   `install_attribution_received` directly to PostHog with `$set_once` (omitting
   `null`/`undefined` keys) and reserve `$set` for authoritative click-ID overwrites
   (`gclid`, `gbraid`, `wbraid`, `gad_source`).
3. **iOS Meta + Apple download reports (no backend server).** Keep the keyword-free
   App Store Custom Product Page (`?ppid=...`), AppsFlyer GCD + SKAN, and your chosen
   RevenueCat/AppsFlyer single variant (Variant A or Variant B above). Run the daily
   **ASC Downloads Ingest** script on a scheduled **GitHub Actions cron workflow**
   (requires `POST /v1/analyticsReportRequests` with `ONGOING` created once per app on
   day one in App Store Connect).
4. **Postbacks without a server.** Under Variant A, route RevenueCat server-to-server
   events straight to AppsFlyer (`af_purchase`, `af_subscribe`); under Variant B, keep
   that integration disabled so purchases are never double-counted. Send client AdMob
   `ILRD` straight to PostHog (`ad_revenue`) and RevenueCat, and let AppsFlyer forward
   configured postbacks to Meta and Google.

For the full multi-service checklist and read-only verification script covering every
link above, see [service map and checklist](../../publish/references/service-setup.md).
