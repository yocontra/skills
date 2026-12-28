# Automating store and ad-network consoles (3-tier ladder)

Agents should avoid handing manual dashboard chores to the operator when an API, CLI, or
harness browser session can perform them. Work down this ladder in order and stop only
at a true owner-only gate.

## 1. The 3-tier automation ladder

| Tier | Method | When to use |
|---|---|---|
| **Tier 1** | **API / CLI** | Always first: `fastlane`, App Store Connect API, Google Play Developer API, SteamCMD / Steam Web API, RevenueCat REST API, PostHog API, Meta Marketing API, Apple Ads API, `wrangler`, `gh`, `butler`, plus device automation CLIs/MCPs (`adb`, `xcrun simctl`, `xcrun devicectl`, `xc-mcp`, Xcode MCP). |
| **Tier 2** | **Harness browser / Device Hub control** | When no API supports the action (or a setting is UI-only): drive the signed-in portal via Playwright / browser MCP to inspect docs, fill forms, toggle settings, upload first artifacts, copy read-only keys, and screenshot read-back. On attached iOS hardware, **Xcode Device Hub** streams and drives actual physical iPhones alongside `xcrun devicectl` / Xcode MCP; `adb` drives physical Android phones over USB or wireless `adb`. |
| **Tier 3** | **Owner-only gate** | Only when a human genuinely must act: legal entity/DUNS/ID verification, tax (`W-8BEN`/`W-8BEN-E`/`W-9`), bank details, signing contracts/NDAs, login/2FA/passkey/CAPTCHA prompts, explicit real-money spend or public-launch/irreversible approvals, recruiting real closed-test players, or subjective human perception (speaker/headphone audio mix feel, in-hand haptic feel, physical grip comfort, and fresh-human emotional fun). |

Before reporting "cannot automate," confirm Tier 1 APIs/CLIs, Tier 2 browser control,
and attached device tools (`adb`, `xcrun simctl`, `xcrun devicectl`, **Xcode Device
Hub**) in the current harness. Never hand off device builds, touch input, screenshots,
frame pacing, crash logs, or thermal telemetry to the owner when those tools can run
them. Never bypass login, 2FA, passkeys, email gates, or CAPTCHA prompts —
pause at the prompt, ask the owner to clear it in the visible browser session, then
resume.

## 2. Safe browser execution rules

- **Use the signed-in session cleanly.** Reuse an authorized browser profile; never ask
  for passwords or print session cookies/tokens in chat or logs.
- **Secrets go straight to env or secret store.** When copying a key from a portal (such
  as Meta's Android Install Referrer Decryption Key), write it directly into the
  project's secret manager or ignored local `.env` without echoing the value in chat.
- **Inspect before committing irreversible actions.** On actions that cannot be undone
  once published (such as live Play Promotional Content or public releases), stop on the
  filled preview screen, capture a screenshot, and get owner approval before clicking
  final Submit unless the request already approved it.
- **Always read back and screenshot.** After saving any form, toggle, or upload, reload
  or navigate back and verify the portal's saved state (uploaded, saved, approved, and
  live are different states).
- **Check the target app ID first.** Before changing settings, uploading builds, or
  submitting forms, verify the exact bundle ID / package ID / app ID in the page header
  so a copied project never mutates the wrong listing.
- **Clean up temporary tabs and screenshots.** Store verification captures only where
  needed and remove stray temporary files before finishing.

## 3. No-API UI matrix (Tier 2 defaults)

Use APIs/CLIs for routine builds, metadata, and drafts; fall back to harness browser
control for the UI-only items below:

| Portal | Tier 2 actions (automate via browser) | Pause / Tier 3 gate |
|---|---|---|
| **Google Play Console** | First `.aab` upload (before API accepts uploads); Managed Publishing toggle; Device Catalog exclusions; Promotional Content / LiveOps submit; Data Safety, IARC rating, Target Audience, Ads declaration, EU DSA trader form, App Access; closed-test opt-in link copy | Google login / 2FA / passkey; recruiting 12 real testers; owner legal/trader confirmation; irreversible live publish approval |
| **App Store Connect** | App Privacy questionnaire; EU DSA trader form; iPhone Duo screenshot slot (if ASC API omits it); Featuring nomination form; portal-only warning/policy inspection; pending agreements page check | Apple ID login / 2FA; legal agreements, bank/tax, public release approval |
| **AdMob** | Physical dev test-device registration; ad unit or SSV callback settings lacking API write; copying third-party mediated seller lines for `app-ads.txt` | Google login / 2FA |
| **Meta App Dashboard / Ads Manager** | Reading Android Install Referrer Decryption Key (`Settings → Basic → Android`); UI-only ad placement previews | Meta login / 2FA / CAPTCHA; flipping live spend on or raising budgets stays Tier 3 |
| **AppsFlyer** | Partner integration event mapping (`AppsFlyer → Meta`, `AppsFlyer → Google`); SKAN conversion-value schema setup | AppsFlyer login / 2FA / SSO |
| **RevenueCat** | Initial store credential/webhook/S2S key binding or UI-only integration toggles lacking REST API v2 endpoints | RevenueCat login / 2FA |
| **Steamworks** | Content Survey (AI disclosure); Germany/USK age-rating questionnaire; Steam Auto-Cloud per-OS paths; UTM Analytics links & reports; store-page user tag curation | Steam Guard / 2FA; `$100` fee, KYC, bank, and tax stay Tier 3 |
| **Other portals** | **itch.io** pricing & Steam-key linking (`butler push` stays Tier 1); **Poki / CrazyGames / YouTube Playables / Discord Activities** submission forms; **Xbox Partner Center / PlayStation / Nintendo** doc reads & cert checklists | Portal SSO / 2FA; enrollment, NDA, and exclusivity contracts stay Tier 3 |

## 4. Reporting back

Summarize work by tier:
- What completed via **Tier 1** API/CLI (with read-back IDs/versions).
- What completed via **Tier 2** browser control (with verified saved states).
- What remains strictly **Tier 3** (grouped into one concise owner-action list).
