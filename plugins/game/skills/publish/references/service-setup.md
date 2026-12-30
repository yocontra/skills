# Service map and launch checklist

Connecting stores, billing, ads, attribution, analytics, and identity across a game studio
breaks in predictable places. Use this single map to wire every service once and audit
N games side by side.

**Verification rule:** tick a line only after you read back proof from the live account.
Never tick a line because code, Terraform, or a local config file exists.

## Contents

- [End-to-end chain every game must prove](#end-to-end-chain-every-game-must-prove)
- [Service dependency map](#service-dependency-map)
- [Master checklist by timing gate](#master-checklist-by-timing-gate)
- [Read-only multi-game checker script](#read-only-multi-game-checker-script)
- [API vs browser-only audit split](#api-vs-browser-only-audit-split)

## End-to-end chain every game must prove

Every live game with paid UA must prove this full chain on a store build before scaling
ad spend:

```text
Instagram / Facebook ad
  -> Meta ad account + Meta app (iOS + Android platform, Play signing key hash, store IDs)
  -> iOS: keyword-free App Store CPP `?ppid=...`
     Android: Play Store link with referrer
  -> Store install -> AppsFlyer (Meta partner active, SKAN enabled) -> App launch
  -> App telemetry -> PostHog (`install_attribution_received`, `first_play`, `purchase`, `ad_revenue`, `ad_load_failed`)
  -> App purchases -> RevenueCat (default offering active; choose ONE AppsFlyer wiring variant below so purchases are never double-counted)
  -> Daily cron -> Apple ASC `ONGOING` download reports -> PostHog (`app_downloads_total_reported`)
```

**Proof:** one test install pushed through each link that appears in PostHog with the
expected `media_source`, plus at least one real event of each required type received
from a store build in the last 30 days (not code inspection alone). For implementation
details — including games with no backend server — see
[attribution wiring](../../monetize/references/attribution-wiring.md).

## Service dependency map

| Service | Depends on | Mode | Timing gate | Live read-back proof |
|---|---|---|---|---|
| **Domain, legal pages & `app-ads.txt`** | DNS, AdMob publisher ID | API / CLI (`curl`) | Day 1 | HTTP 200 on `/`, `/privacy`, `/terms`, `/support`, `/app-ads.txt` matching publisher ID; homepage renders visible HTML text (app name + purpose), not a canvas-only page |
| **GitHub Actions vars & secrets** | Repo created, signing keys, store/API tokens | API / CLI (`gh`) | Day 1 | `gh variable list` and `gh secret list` name parity against a reference game (never print values) |
| **App Store Connect** | Apple Developer account, bundle ID, privacy URLs | **Tier 1** API (JWT; incl. screenshots, in-app purchases, `CPP` pages); **Tier 2** browser for privacy/DSA questionnaires | Day 1 (record, locales, `analyticsReportRequests`); after build (TestFlight testers); after review metadata (IAP screenshot) | `/v1/apps/{id}/inAppPurchasesV2` (none in `MISSING_METADATA`), `/appCustomProductPages` (`meta-ios` copy/locales/images complete, zero search keywords), `/analyticsReportRequests` (`ONGOING` + `ONE_TIME_SNAPSHOT`), `/betaGroups` |
| **Google Play** | Play Console account, package ID, signing key | **Tier 1** API (`androidpublisher` v3); **Tier 2** browser for first `.aab` upload & App Content forms | Day 1 (record, listings, App Content); after Billing bundle upload (`/oneTimeProducts`) | `/androidpublisher/v3/applications/{pkg}/oneTimeProducts` (never legacy `/inappproducts`, which returns `403 "migrate"`), tracks, listings, images, Play App Signing SHA-1 recorded |
| **Play Games Services & Google OAuth brand** | Play App Signing SHA-1, visible-text homepage, app icon | **Tier 1** API (`gamesconfiguration`); **Tier 2** browser (OAuth brand page & Publish) | After Play App Signing key exists | Android OAuth client uses **Play App Signing SHA-1** (not upload key); credential attached; brand icon uploaded; every achievement name/description diffed before Publish (published achievements cannot be deleted) |
| **RevenueCat** | ASC keys + notifications V2, Play service account + Pub/Sub topic | **Tier 1** REST API v2 (apps/products/offerings); **Tier 2** browser for Play creds/permissions, RTDN & icon | Day 1 (offering + Apple keys); after Play bundle (Play creds + RTDN) | Separate app icon uploaded; default offering returns products on both platforms; Google service account holds both **"View financial data"** and **"Manage orders and subscriptions"** for that app; Play Real-Time Developer Notifications wired to one Pub/Sub topic per game |
| **AdMob** | App IDs, `app-ads.txt`, UMP languages, live store URLs | **Tier 2** browser (live console; pause at Tier 3 login/2FA only) | Day 1 (apps, units, UMP); after publication (store links) | Unique interstitial + rewarded unit IDs per platform; publisher ID matches `app-ads.txt`; UMP consent message published in **all active languages** (e.g. 31+ EU languages + US states, not 1); store links attached on both apps (limited ads until linked) |
| **Meta Business & App** | Privacy/terms/deletion URLs, Play signing key hash, store IDs | **Tier 2** browser (Meta dashboard; pause at Tier 3 login/2FA/spend approval) | Day 1 (app + URLs + category + Connect assets); after key (Android platform); pre-launch (Publish); after publication (store IDs) | Separate app icon uploaded; app connected to ad account (`business.facebook.com > Settings > Apps > <app> > Connect assets`); privacy/terms/data-deletion URLs + Games category; Android platform (package, activity class, key hash = base64 of Play App Signing SHA-1) added so the Install Referrer Decryption Key appears (**never copy clear-text key into chat, logs, or screenshots**); app mode moved `In development` -> `Live`; public store IDs added after release |
| **AppsFlyer** | App IDs, Meta partner credentials, SKAN schema, signed-in session | **Tier 2** browser once signed in (**Tier 3** pause only for login/2FA/SSO) | Day 1 / pre-launch | Both iOS and Android apps registered; Meta partner active; Android **Install Referrer Decryption Key** pasted in `Partner Integrations > Meta ads > General settings` (**copy securely, never echo in logs/chat**); iOS **SKAN tab > Login** completed with the Meta account owning the ad account (**owner login/SSO**); **"Advanced data sharing"** and **"Advanced matching"** match store privacy disclosures; matches chosen RevenueCat/AppsFlyer variant |
| **PostHog + ASC ingest** | Project ID, personal API key, ASC `ONGOING` report request | API (HogQL SQL) + GitHub Actions cron | Day 1 (project + dashboard + ingest workflow); live proof after store build | 30-day HogQL SQL counts show `>= 1` live event from a store build for each required type (`install_attribution_received`, `first_play`, `ad_revenue`, `ad_load_failed`, `purchase`, `app_downloads_total_reported`) |

## Master checklist by timing gate

### Day 1 (before first store upload)

- [ ] **Domain & legal pages:** `/`, `/privacy`, `/terms`, `/support`, and `/app-ads.txt` answer HTTP 200. Homepage contains **visible HTML text** with the app name and purpose — Google OAuth brand verification rejects a canvas-only game homepage.
- [ ] **`app-ads.txt` match:** publisher ID matches the live AdMob account exactly.
- [ ] **GitHub CI vars/secrets:** `gh variable list` and `gh secret list` match your studio reference game name for name (keep secret values out of logs and repos).
- [ ] **ASC record & locales:** app record created, bundle ID locked, all target locales populated, capabilities and Game Center drafts configured.
- [ ] **ASC `analyticsReportRequests`:** call `POST /v1/analyticsReportRequests` (`ONGOING`) once per app (plus `ONE_TIME_SNAPSHOT`) on day one, and verify live status per app. Without `ONGOING`, Apple stops delivering daily download reports to PostHog.
- [ ] **Daily ASC Downloads Ingest workflow:** schedule the bundled portable script (`bun run ${CLAUDE_PLUGIN_ROOT}/scripts/asc_downloads_ingest.ts --app-id <id> --project-id <id> --dry-run` to test, then run daily on GitHub Actions cron) so Apple `First-time download` rows land in PostHog automatically.
- [ ] **ASC Custom Product Page (`meta-ios`):** created with zero search keywords, current copy, populated locales (audit for empty languages), and complete screenshots.
- [ ] **Play record & App Content:** app record created, package ID locked, locales populated, App Content forms filled, website link set.
- [ ] **RevenueCat offerings & icons:** app created, separate icon uploaded, Apple keys attached, ASC Server Notifications V2 configured for prod and sandbox, default offering returns active products.
- [ ] **AdMob apps, units & UMP consent:** separate iOS and Android apps with unique interstitial and rewarded unit IDs. Confirm the UMP consent message is published in **all active languages** (e.g. 31+ EU languages + US states), not left on 1 language.
- [ ] **Meta app & identity check:** app icon uploaded separately, privacy/terms/data-deletion URLs set, category set to Games. Connect the app to the ad account (`business.facebook.com > Settings > Apps > <app> > Connect assets`). Confirm in Business Manager whether this game shares a studio Ad Account, Facebook Page, and Instagram account or needs dedicated assets before ad spend.
- [ ] **AppsFlyer (Tier 2 once signed in; Tier 3 pause for login/2FA/SSO):** both iOS and Android apps registered, Meta partner active, SKAN configured:
  - **Android Install Referrer Decryption Key:** paste the Meta key (from Meta app `App settings > Basic > Android`) into `AppsFlyer > Partner Integrations > Meta ads > General settings` (Tier 2 inside the signed-in session — never echo the key into chat, logs, or screenshots). For games **without a server**, AppsFlyer decrypts the Play referrer with this key; for games **with a backend server**, decrypt server-side and store it in your attribution table instead (see [attribution wiring](../../monetize/references/attribution-wiring.md)).
  - **iOS SKAN login (Tier 3 owner auth):** complete `AppsFlyer > Meta ads > SKAN tab > Login` using the Meta account that owns the ad account. Without it, Meta sends no SKAN reports.
  - **Privacy-switch parity:** confirm **"Advanced data sharing"** and **"Advanced matching"** match the privacy answers declared in both App Store Connect and Google Play.
  - Choose **exactly one** RevenueCat/AppsFlyer purchase-reporting variant so purchases are never double-counted:
  - *Variant A (RC -> AppsFlyer S2S):* send `$appsflyerId` to RevenueCat and enable RevenueCat's AppsFlyer integration.
  - *Variant B (consent-minimized / direct):* set `$appsflyerId` to `null` in RevenueCat on purpose and keep RevenueCat's AppsFlyer integration **disabled**.
- [ ] **PostHog:** project created, launch dashboards provisioned via `posthog_dashboards.ts`.

### After first signed build (on store test tracks)

- [ ] **TestFlight internal testers:** add testers to the internal group (Apple refuses before the first build exists).
- [ ] **Google Play one-time products:** create via `androidpublisher` `/oneTimeProducts` (not deprecated `/inappproducts`, which returns `403 "migrate"`). Google allows creating products only after a bundle containing Billing is uploaded.
- [ ] **Apple IAP review screenshot:** upload a review screenshot so each IAP leaves `MISSING_METADATA` state.
- [ ] **RevenueCat Google Play credentials:** grant the service account **both** `"View financial data"` **and** `"Manage orders and subscriptions"` for this specific app in Play Console. Catalog checks can pass before these permissions exist, making a broken setup look half-working.
- [ ] **RevenueCat Play RTDN (Pub/Sub):** create one Cloud Pub/Sub topic per game, grant Google Play publish permission, connect it in RevenueCat after the first bundle, and confirm the topic shows an active RevenueCat subscription.
- [ ] **Play Games Services:** create the Android OAuth client using the **Play App Signing SHA-1** (not the upload key), attach it as a credential, upload the icon on the Google OAuth brand page, diff **every achievement name and description** for stale wording (published achievements cannot be deleted), then click Publish.
- [ ] **Meta Android platform:** add Android platform with package name, activity class, and **key hash** (base64 of the **Play App Signing SHA-1**). The **Install Referrer Decryption Key** appears only after this step, in clear text on the page — never copy it into chat, logs, or screenshots.
- [ ] **Meta app publish:** switch the Meta app from **`In development`** to **`Published` / `Live`** before running paid traffic.

### After publication

- [ ] **AdMob store links:** attach both public App Store and Google Play URLs inside AdMob. Until linked, AdMob shows no app icon and limits ad serving.
- [ ] **Meta public store IDs:** add both public store IDs to the Meta app settings.

### End-to-end store-build proof (before scaling paid UA)

- [ ] **Sandbox purchase & restore:** completed on real iOS and Android store builds.
- [ ] **Live ad test:** real store-build ad delivers `ad_impression`, `ad_revenue`, and `ad_closed` (plus `ad_load_failed` wired for both formats on both platforms).
- [ ] **PostHog 30-day live event proof:** HogQL SQL confirms `>= 1` real event from a store build for every required event (`install_attribution_received`, `first_play`, `purchase`, `ad_revenue`, `ad_load_failed`, `app_downloads_total_reported`). Never treat code presence as proof — live games frequently miss an entire event category silently.
- [ ] **Test install through the full chain:** click -> store -> install -> PostHog shows expected `media_source`.

## Read-only multi-game checker script

Run one read-only table across N games with zero third-party dependencies:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/service_check.ts games.json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/service_check.ts games.json --markdown
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/service_check.ts games.json --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/service_check.ts games.json --offline   # skip network calls
```

See `--help` for env vars (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY` / `ASC_PRIVATE_KEY_PATH`, `GOOGLE_PLAY_ACCESS_TOKEN` / `GOOGLE_PLAY_SA_JSON`, `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_HOST`). Missing credentials degrade cleanly to `SKIP`, never printing secret values. Browser-only dashboards are represented in the same table using optional `browserChecks` statuses (`pass` / `fail` / `pending`), defaulting to `BROWSER`.

Example `games.json`:

```json
{
  "games": [
    {
      "name": "Example Game",
      "repo": "owner/example-game",
      "domain": "example-game.example.com",
      "homePath": "/about.html",
      "admobPublisherId": "pub-0000000000000000",
      "bundleId": "com.example.game",
      "packageName": "com.example.game",
      "ascAppId": "1234567890",
      "ascCppName": "meta-ios",
      "playGamesAppId": "987654321",
      "posthogProjectId": "123456",
      "requiredVars": ["APP_ID"],
      "requiredSecrets": ["ASC_KEY_ID"],
      "browserChecks": {
        "revenuecat": "pending",
        "admob": "pending",
        "meta": "pending",
        "appsflyer": "pending",
        "google_oauth_brand": "pending"
      }
    }
  ]
}
```

## API vs browser-only audit split

| Checkable without a browser (API / CLI / SQL) | Browser-only (Tier 2; Tier 3 pause only for login/2FA/SSO) |
|---|---|
| App Store Connect API (`appStoreVersions` + build, `inAppPurchasesV2`, `appCustomProductPages` versions/localizations/screenshots, `analyticsReportRequests`, `betaGroups`, Game Center, server notifications URL) | RevenueCat UI-only bindings (service account permissions, RTDN Pub/Sub link, app icon; CRUD stays Tier 1 API) |
| Google Play `androidpublisher` v3 (`/oneTimeProducts`, tracks + `versionCodes`, listings + image counts via temporary deleted edit) | AdMob (store links, app icon, UMP consent languages) |
| Google Play Games `gamesconfiguration` API (achievements) | Meta Business & App (icon, platform hashes, store IDs, Page/IG/ad account mapping) |
| PostHog HogQL SQL per project (30-day live event counts via `POSTHOG_HOST`) | AppsFlyer (Meta partner toggle, Install Referrer key paste, SKAN login, postback mapping) |
| `gh variable list` / `gh secret list` (repo + GitHub environment names only) | Google OAuth Brand page (icon, verification state) |
| `curl` / `fetch` for legal pages (trying `<path>` and `<path>.html`), `>= 80`-char visible homepage text + app name (optional `homePath`), and `app-ads.txt` | |
