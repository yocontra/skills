# Store compliance, privacy manifests, and rejection playbook

Shipping multiple games a month multiplies review scrutiny. Build differentiation, SDK
privacy answers, account deletion, and honest disclosures into every title so approvals
stay fast and developer accounts stay safe.

For build/CI signing and packaging pitfalls, see
[release engineering](release-engineering.md). For platform store timelines, see
[phones and TV](phones-and-tv.md) and [global regulations](territories.md).

## Contents

- [1. Multi-game differentiation (Apple 4.3(a) & Play Repetitive Content)](#1-multi-game-differentiation-apple-43a-play-repetitive-content)
- [2. Four-SDK privacy and data safety matrix](#2-four-sdk-privacy-and-data-safety-matrix)
- [3. Account deletion (5.1.1(v)) and Sign in with Apple (4.8)](#3-account-deletion-511v-and-sign-in-with-apple-48)
- [4. Mixed-audience / Families traps, age gates, and ratings](#4-mixed-audience-families-traps-age-gates-and-ratings)
- [5. Honest disclosures (AI content, odds, subscriptions)](#5-honest-disclosures-ai-content-odds-subscriptions)
- [6. Fast rejection playbook](#6-fast-rejection-playbook)
- [7. Recent policy shifts and pre-submission grep scans](#7-recent-policy-shifts-and-pre-submission-grep-scans)

## 1. Multi-game differentiation (Apple 4.3(a) & Play Repetitive Content)

Sharing an engineering chassis (analytics, billing, consent, CI, save migrations) is
fine; shipping re-skins is not. Apple Guideline **4.3(a)** (Spam) and Google Play's
**Repetitive Content** policy suspend whole developer accounts when listings look like
clones. Give every game in the flywheel:

- A genuinely **distinct core mechanic** and player goal.
- A **distinct art direction, color palette, typography, and UI skin**.
- Original **levels, audio, progression content, and store assets**.
- Unique **branding, screenshots, and store description** (avoid reusing copy
  templates).

## 2. Four-SDK privacy and data safety matrix

When bundling the common mobile game stack (**AdMob**, **RevenueCat**, **PostHog**,
**AppsFlyer**), declare every required-reason API and data category accurately on both
stores before upload:

- **iOS `PrivacyInfo.xcprivacy` (required-reason APIs):**
  - `NSPrivacyAccessedAPICategoryUserDefaults` (typical reasons: `CA92.1`)
  - `NSPrivacyAccessedAPICategoryFileTimestamp` (typical reasons: `C617.1`, `0A2A.1`, `3B52.1`)
  - `NSPrivacyAccessedAPICategorySystemBootTime` (typical reason: `35F9.1`)
  - `NSPrivacyAccessedAPICategoryDiskSpace` (typical reasons: `E174.1`, `85F4.1`)
  - Keep `NSPrivacyTracking` and `NSPrivacyTrackingDomains` aligned with whether the
    build actually tracks across apps. Use current SDK versions that bundle their own
    privacy manifests.
- **App Store App Privacy & Google Play Data Safety:** audit actual runtime network
  calls and SDK docs for each release:
  - *AdMob:* device/ad IDs, approximate location (IP), ad interactions, diagnostics
    (advertising, analytics).
  - *RevenueCat:* user ID, purchase history (app functionality, analytics).
  - *PostHog:* user ID, gameplay/product events, crash diagnostics, session replay if
    enabled (mask sensitive views and user text).
  - *AppsFlyer:* device ID (if ATT granted), install/conversion attribution, purchase
    events (measurement only).
- Match ad content ratings and age ratings to the **actual** game content and UGC rules.

## 3. Account deletion (5.1.1(v)) and Sign in with Apple (4.8)

- **Self-serve in-app deletion:** any app supporting account creation must let players
  delete their account inside the app (plus a web deletion URL for Google Play).
  - Make deletion **idempotent**: revoke Sign in with Apple tokens best-effort
    (`POST https://appleid.apple.com/auth/revoke`), delete user-uploaded blobs and the
    billing customer record, then cascade owned rows and anonymize shared-world records.
  - Remind active subscribers to cancel recurring billing in OS subscription settings
    (deleting an app account does not cancel an Apple or Google subscription).
- **Sign in with Apple (Guideline 4.8):** whenever a third-party social login is offered
  on iOS, offer Sign in with Apple with equal prominence. Watch OAuth `form_post`
  callback pitfalls where third-party cookies fail — use database-backed state tokens
  for cross-site callbacks.

## 4. Mixed-audience / Families traps, age gates, and ratings

- **Google Play Families & mixed-audience trap:** stylized, colorful, or cartoon games
  can be flagged as "appealing to children" even when targeting teens or adults. When
  children are in the audience, use **Google Play Families Self-Certified Ads SDKs
  only**, disable behavioral targeting, pass `tagForChildDirectedTreatment` /
  `tagForUnderAgeOfConsent` flags, and avoid un-gated external links or social login.
- **Neutral age gates & parental gates:** ask age neutrally (no pre-filled birth year,
  no `"Are you 13+?"` yes/no prompt, stored locally without collecting PII). Place a
  real parental gate (non-trivial prompt a young child cannot randomly tap past) before
  external links, purchases, or privacy settings in kids/mixed-audience apps.
- **Age-rating pipelines:** **IARC** feeds Play, Xbox, Nintendo, and Epic Games Store;
  Apple and Steam use their own questionnaires; physical/special console cases may still
  need standalone ESRB/PEGI/CERO filings. UGC, open chat, real-money purchases, and
  loot boxes escalate ratings significantly.

## 5. Honest disclosures (AI content, odds, subscriptions)

- Label AI-generated store/in-game art accurately where Play or Steam requires it (see
  [licensing, IP, and AI disclosures](legal-and-ip.md)).
- Avoid passing off offline cinematic renders as real gameplay on a store page.
- Disclose drop odds before any randomized paid purchase; state full subscription trial
  and renewal terms plainly using live store prices.
- **No review gating or covert fingerprinting.** Use only native rating prompts
  (`SKStoreReviewController` / `requestReview` on iOS; Play In-App Review API on
  Android). Apple Guideline **`5.6.1`** and Google Play's Ratings/Reviews policy forbid
  custom `"Enjoying the app?"` pre-screeners that route unhappy players away from the
  store, incentives for ratings, or bypassing API quotas. Route optional bug/feedback
  links separately inside Settings for everyone. Avoid covert device fingerprinting
  (such as probing keyboard dictionaries or undocumented system APIs) — it risks
  Apple `5.1.1`/`5.1.2` rejection and violates Privacy Manifest disclosures.

## 6. Fast rejection playbook

When a review rejects a build: quote the exact rule, reproduce what the reviewer saw on
that exact device class (often **iPad**, clean install, sandbox account, **no ATT**),
fix the root cause, reuse the existing open review submission when possible, and reply
in a few plain sentences. Appeal only when the build genuinely followed the rule.

| Code / issue | Usual root cause | Fix |
|---|---|---|
| `2.1` App Completeness | Missing sandbox path, ATT primer skipped by timer, reviewer blocked by login | Remove watchdog timers on ATT/UMP; provide working reviewer notes/demo access |
| `2.3.7` Metadata | Banned words (`free`, `#1`, competitor marks) or misleading copy/screenshots | Lint with `aso_lint.ts --dir`; match screenshots strictly to live public build |
| `2.3.10` Platform refs | Mentions Android, Google Play, or rival store marks in iOS metadata/UI | Strip other-platform names and logos from iOS copy and screenshots |
| `2.3.13` In-App Events | Event promotes a recurring/always-on feature | Promote only genuinely new content, modes, or seasonal updates |
| `2.5.4` Background Modes | Unused `audio` or `location` background mode | Remove mode or document clear reviewer-reachable locked-screen flow |
| `3.1.1` IAP | External payment link where restricted, broken restore, missing subscription terms | Route digital goods through store billing, show restore + clear trial timeline |
| `3.1.2` Trial & pricing UI | Free-trial toggle/switch/popup, derived per-week price larger than billed total, missing EULA/Privacy/auto-renew text | Replace toggle with separate plan cards; keep billed total `>=` per-week prominence (`3.1.2(c)`) |
| `4.3(a)` Spam | Game looks like a template clone of an earlier title | Substantially differentiate core mechanic, art, audio, levels, and store identity |
| `4.8` / `5.1.1(v)` | Missing Sign in with Apple or in-app account deletion | Add equal-prominence Apple login and idempotent deletion + token revoke |
| `5.6.1` / Play Reviews | Custom pre-screen rating popup or review gating | Switch to native OS review API only; keep feedback links open to all players |

## 7. Recent policy shifts and pre-submission grep scans

Confirm live Apple, Google, and regional regulations before relying on specific deadlines:

- **Apple `Multiseat` (default-on for eligible subscriptions):** App Store Connect can
  enable multi-seat sharing by default. Explicitly disable or cap it for single-player
  game subscriptions so one purchase does not share unexpectedly.
- **Google Play chargebacks:** developers absorb order price minus service fee plus
  chargeback fee. Handle `PendingRefundReviewNotification` real-time notifications by
  calling `orders.reviewrefund` **within `24` hours** with `obfuscatedAccountId` and
  usage evidence (**first call wins** — later calls return OK but are ignored).
- **Play Billing Library (`PBL`):** track the current required minimum (`PBL 8+` / newer
  major versions) and Play's eligibility-discount disclosure rules in live Play Console
  docs before each update.
- **External / web billing & EU withdrawal:** gate US Apple external links on
  `Storefront.current?.countryCode` (`3.1.1(a)` rejects them elsewhere). For EU D2C web
  distance contracts, verify EU Directive 2023/2673 withdrawal-button and durable-receipt
  rules, plus current UK DMCCA requirements.

Run quick pre-submission scans (`R1–R6`) over your source tree before uploading:
- **`R1` Restore path:** verify every paywall calls a real Restore Purchases handler.
- **`R2` Payment SDKs:** flag unauthorized third-party payment SDKs in mobile binaries.
- **`R3` External links:** verify any web checkout link is storefront-gated.
- **`R4` PBL version:** confirm Android billing library is `>= 8.0`.
- **`R5` Refund review:** confirm Play backend handles `orders.reviewrefund`.
- **`R6` Cancel friction:** grep UI copy for `"call to cancel"` or `"email to cancel"`.

As an optional helper, check store metadata offline before building or submitting:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/aso_lint.ts --dir ./fastlane/metadata --json
```
