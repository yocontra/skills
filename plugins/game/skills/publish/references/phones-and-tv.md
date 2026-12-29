# Phones and TV

Mobile builds stay under 800 MB in total. Check the size that each store reports for a real
device, plus everything the game downloads, not the size of the file you upload.

## Apple: iPhone, iPad, Mac, Apple TV

- Uploads need a recent Xcode and SDK; Apple raises the minimum each spring. Check
  "Upcoming requirements" before you plan a date.
- Keep the App Store version string identical to the build version and analytics
  `$app_version` so store metrics, crash reports, and cohorts join cleanly.
- One record can hold every Apple platform, so a purchase carries across. Each platform
  still has its own build, signing profile, version, screenshots, and review.
- Declare capabilities such as Game Center and iCloud before you make the profile. Include
  a privacy manifest for your own use of the listed system APIs, and use SDK versions that
  carry theirs. Missing entries can stop an upload.
- Send the first in-app purchases together with the app version. First-of-type Game Center
  achievements, leaderboards, activities, and challenges must also travel with an app
  review submission (`FIRST_OF_TYPE_MUST_ATTACH_VERSION_FOR_REVIEW`). Live achievement point
  values freeze once shipped, so budget points across the 1,000-point cap carefully. If a
  review is pulled, check that purchases and Game Center entries were not left behind.
- Refresh promotional text (170 characters, editable without a new binary) every release.
- Leave worldwide availability enabled by default; Apple and Google enforce license,
  trader, and age-rating holds automatically. See
  [global distribution and regional rules](territories.md) for China, South Korea,
  Vietnam, EU, and other regulated markets.
- TestFlight is the pipe test. Outside testers need a short review too.
- Reviewers use sandbox purchases, a clean device, and often an iPad or no tracking
  permission. Try it that way first.
- iPhone Duo: check the build closed, partly open, and open, and see whether App Store
  Connect wants its own screenshots.
- Mac: sign and notarize outside the store; sandbox inside it.

## Google: phones, tablets, Google TV

- Personal accounts opened after 13 November 2023 must run a closed test with at least 12
  testers opted in for 14 days in a row before they can publish. Configure the closed
  track and copy the opt-in link via API or harness browser
  ([browser automation ladder](browser-automation.md)); recruiting 12 real testers is an
  owner-only gate.
- The first bundle may have to be uploaded in Play Console before the API accepts
  uploads — do that via harness browser and verify processing, then switch to Play
  Developer API / Fastlane. Toggle Managed Publishing in Play Console via browser and
  verify state before committing API edits (with it off, every committed edit goes
  straight to review and live on approval). The first production release goes to
  everyone; stage later ones.
- New apps and updates must target Google Play's current required API level (raised annually). Recently
  it is 36 for phones and 34 for TV.
- Keep **Play Integrity API monitor-only** by default: never block, degrade, or nag
  uncertified or budget phones, which many honest players use in emerging markets. Log
  verdicts server-side as one signal alongside gameplay evidence.
- When App Store What's New exceeds Play's 500-character limit, ship a shorter
  `play_release_notes.txt` alongside it. Replace screenshot slots cleanly rather than
  appending.
- Budget phones decide your reach. Inspect Play Console's Device Catalog via harness
  browser to check which devices are excluded, and why, before launch.
- On Exact mobile and TV builds, configure `minSdkVersion`, `host.android.television`,
  ARM splits, and the OpenGL ES 3.1 fallback per the
  [Exact Android and TV guide](../../create/references/exact.md).
- Test the bundle as Play delivers it. Shrinking and splitting can drop a library or an
  asset that worked in debug.

## Television, both stores

A TV version is a port, not a resize.

- Everything works with the remote alone: focus is always visible, moves where the eye
  expects, and Back always does the sensible thing. Support controllers and say so. Apple
  has rules about requiring one, so check them.
- Text and targets are readable from three meters, inside the overscan-safe area.
- TV chips are weak and the panel is often 4K. Native resolution still holds, so give the
  TV its own scene budget.
- Take out what a TV cannot do: touch prompts, haptics, sensors, links to a browser, and
  often phone ad and tracking SDKs. The privacy answers must then match.
- Apple TV: a layered icon with an opaque back layer, and Top Shelf art. Local storage can
  be cleared by the system, so keep saves in iCloud.
- Google TV: a launcher banner, the leanback launcher entry, and touch marked as not
  required. It ships in the same listing with its own bundle; keep both in every release.
