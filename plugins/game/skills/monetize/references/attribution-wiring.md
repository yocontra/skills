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
- **RevenueCat `$appsflyerId` deduplication.** AppsFlyer re-delivers cached conversion
  data on every launch, and RevenueCat treats `$appsflyerId` as immutable (backend error
  `7263`). Persist the last ID sent per RevenueCat `appUserId` so relaunches skip
  resending while sign-ins and reinstalls send once.
- **AdMob `ILRD` forwarding.** Send every ad lifecycle event (`loaded`, `displayed`,
  `clicked`/`opened`, `failed_to_load`, `revenue`) to RevenueCat and/or PostHog with
  distinct `placement` names, Google's `impressionId`, `revenueMicros`, `currency`,
  `precision`, and `networkName` so ad revenue stays separated by slot and attributable
  per cohort.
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
