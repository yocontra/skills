# Release engineering, CI/CD, signing, and crash symbolication

This reference outlines practical defaults for automating builds, tests, signing, store
checks, and crash symbol uploads so shipping frequently stays boring, reproducible, and
safe. Keep rules engine-agnostic and adapt stages to your own CI provider and build
system.

For store submission rules and rejections, see
[store compliance and rejections](store-compliance-and-rejections.md). For staged
rollouts and kill switches, see [live-ops and incidents](live-ops-and-incidents.md).

## Contents

- [1. CI pipeline and release integrity](#1-ci-pipeline-and-release-integrity)
- [2. Signing and environment flavor guards](#2-signing-and-environment-flavor-guards)
- [3. iOS packaging pitfalls](#3-ios-packaging-pitfalls)
- [4. Android packaging and R8 pitfalls](#4-android-packaging-and-r8-pitfalls)
- [5. OTA / script update gates](#5-ota-script-update-gates)
- [6. Crash symbolication and native exit reasons](#6-crash-symbolication-and-native-exit-reasons)
- [7. Optional pre-flight helper](#7-optional-pre-flight-helper)

## 1. CI pipeline and release integrity

Pin CI action commits by full SHA (not floating tags) and pin tool versions in one config
file (such as `mise.toml`) so local and CI builds match.

- **PR validation gates (run on every PR):**
  - Lint, format check, typecheck, and fast headless unit/logic tests.
  - `level_validate.ts` (if data-driven levels changed) and `audio_lint.ts` (if audio
    changed).
  - `i18n` catalog integrity + hardcoded-string ratchet + offline `aso_lint.ts --dir`.
  - `native_res_lint.ts` (native resolution) and `bundle_budget.ts` (`<= 800 MB`).
  - Set realistic CI timeouts for large binary/asset checkouts (avoid tight 10 min limits
    that cancel mid-clone).
- **Tag-driven release workflows (`v*`):**
  - **Reject reruns** (`GITHUB_RUN_ATTEMPT == 1`) and abort if the default branch moved
    since tagging, so a partial release never re-ships mixed commits.
  - **Bind deploys to tested artifacts:** record the SHA-256 digest of the QA-tested
    build and promote that exact signed artifact — never rebuild between QA and release.
  - **Archive permanently:** signed `.ipa`/`.aab`/desktop bundles, crash symbols (`dSYM`,
    `.so`, `mapping.txt`, source maps), and release receipts.
  - **Build matrix with `fail-fast: false`** so an iOS failure does not cancel an Android
    upload.
  - **Detached-worktree local fallback:** keep a reproducible local build script that
    runs from a clean detached worktree, strips stray `PUBLIC_*` / `GIT_*` env vars, and
    tags the commit so CI skips duplicate builds.
  - *Tooling pitfall:* if using cloud mobile builders with Node CLIs (like `eas-cli`),
    run the CLI under Node if Bun truncates signed-URL tarball uploads.

## 2. Signing and environment flavor guards

- Keep signing keys, keystores, and API service-account JSON files **out of git** and backed
  up securely. (Legacy Keychain/build tools may require `openssl pkcs12 -legacy` 3DES
  export for `.p12` compatibility.)
- **App Store Connect API quirks:** Apple caps active team API keys — reuse existing keys
  before creating new ones. A misleading *"Only Admin/Account Holder can create keys"*
  error also fires when an Apple agreement is pending
  (`appstoreconnect.apple.com/agreements`); new keys take a few minutes to activate.
  Expect **gzip-only** responses from `/financeReports` and `/salesReports`,
  **`text/csv`-only** from offer-code `/values` (`Accept: application/json` returns
  `406`), and include matching `included` entries (`type` + `id`) for `${local-id}`
  inline creates or ASC returns `409 RELATIONSHIP.INVALID`.
- Keep the version string **identical** across store listing, binary version, and
  analytics `$app_version` so crashes, cohorts, and store stats join cleanly.
- **Fail at config/compile time** if test billing keys (`test_*`), test ad unit IDs, or
  debug/agent-clock hooks appear in `production`, `staging`, or `preview` builds — and
  never allow dev builds to silently fall back to live production APIs or live ad units.

## 3. iOS packaging pitfalls

- Set `ITSAppUsesNonExemptEncryption: false` (when accurate) to avoid export-compliance
  prompts blocking TestFlight/App Review.
- Declare explicit `CFBundleLocalizations` matching every shipping language. Nest
  localized `InfoPlist.strings` strictly inside the iOS config (putting them at a shared
  root can trigger Android `ExtraTranslation` lint errors).
- Include usage/purpose strings for every restricted API (`ITMS-90683` rejects missing
  strings; disabling a plugin improperly can strip them).
- Declare exact required entitlements (`game-center`, `applesignin`,
  `increased-memory-limit` when needed). Missing `game-center` makes sign-in silently
  report unavailable.
- **Avoid unused `UIBackgroundModes`** (such as `audio` or `location`) without a
  reviewer-reachable demo (Guideline 2.5.4 rejection).
- Keep extension target names space-free if your cloud build tool requires it.

## 4. Android packaging and R8 pitfalls

- Keep `targetSdkVersion` current (check live Play API requirements for phones and TV) and
  `usesCleartextTraffic: false`.
- Strip unused permissions and foreground services explicitly (`tools:node="remove"`)
  until Play demo videos are filed; avoid leaving background location or overlay
  permissions behind.
- Mark optional hardware `<uses-feature android:required="false" />` (camera, GPS,
  microphone, auto-focus) so budget phones stay eligible in Play Console.
- Include foldable `configChanges` (`orientation|screenSize|smallestScreenSize|screenLayout`,
  excluding `density`) so folding mid-play does not recreate the activity.
- Exclude secure-storage tokens and MMP IDs from Android auto-backup
  (`fullBackupContent` / `dataExtractionRules`) so restored installs do not inherit stale
  device identity.
- **R8 minification (`proguard-android-optimize.txt`):** keep rules for reflection,
  serialization records, JNI/JS bridges, and native SDKs (Play expects DEX optimization).
  Watch third-party dependencies whose consumer ProGuard rules ship `-dontoptimize` —
  that silently disables R8 optimization app-wide! Bundle `mapping.txt` in AAB
  `BUNDLE-METADATA` for Play Console retracing.

## 5. OTA / script update gates

When shipping JS/script/content over-the-air updates between store builds:

- **Native fingerprint gate:** diff the native dependency/config fingerprint against the
  shipped binary baseline (`runtimeVersion`) and block any OTA that expects missing
  native modules (shipping a new native module via OTA crashes old installs on launch).
- **Asset-count & scale-set cap:** enforce platform asset caps (for example, `<= 1,000`
  embedded OTA files), keep `@2x`/`@3x` scaled sets together, and keep sandboxed web
  bundles intact. Skip OTA for any platform with no matching baseline binary.

## 6. Crash symbolication and native exit reasons

- Upload symbols on every release: iOS **`dSYM`**, Android NDK **`.so`** + R8
  **`mapping.txt`**, and JS/WASM **source maps** so `>= 99.5%` crash-free gates are
  backed by readable stack traces.
- Capture OS exit telemetry where available: Android API 30+ **`ApplicationExitInfo`**
  (`REASON_ANR`, `REASON_CRASH_NATIVE`, `pssKb`, capped tombstone excerpt) and iOS
  **MetricKit** (`MXMetricManagerSubscriber`).
- Filter non-actionable client noise (for example, device-full `ENOSPC` or cancelled
  analytics fetches) before alerting.

## 7. Optional pre-flight helper

`release_preflight.ts` is an optional check before building or submitting a release:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/release_preflight.ts ./release-preflight.json \
  --require-symbols --json
```
