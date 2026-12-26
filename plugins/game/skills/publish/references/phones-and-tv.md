# Phones and TV

Mobile builds stay under 800 MB in total. Check the size that each store reports for a real
device, plus everything the game downloads, not the size of the file you upload.

## Apple: iPhone, iPad, Mac, Apple TV

- Uploads need a recent Xcode and SDK; Apple raises the minimum each spring. Check
  "Upcoming requirements" before you plan a date.
- One record can hold every Apple platform, so a purchase carries across. Each platform
  still has its own build, signing profile, version, screenshots, and review.
- Declare capabilities such as Game Center and iCloud before you make the profile. Include
  a privacy manifest for your own use of the listed system APIs, and use SDK versions that
  carry theirs. Missing entries can stop an upload.
- Send the first in-app purchases together with the app version. If a review is pulled,
  check that the purchase was not left behind.
- TestFlight is the pipe test. Outside testers need a short review too.
- Reviewers use sandbox purchases, a clean device, and often an iPad or no tracking
  permission. Try it that way first.
- iPhone Duo: check the build closed, partly open, and open, and see whether App Store
  Connect wants its own screenshots.
- Mac: sign and notarize outside the store; sandbox inside it.

## Google: phones, tablets, Google TV

- Personal accounts opened after 13 November 2023 must run a closed test with at least 12
  testers opted in for 14 days in a row before they can publish. Start it early with people
  who will play.
- The first bundle may have to be uploaded by hand in the console before the API will
  accept anything. The first production release goes to everyone; stage the later ones.
- New apps and updates must target a recent API level, raised each August. Since August 2026
  it is 36 for phones and 34 for TV.
- Budget phones decide your reach. Look at which devices the console excludes, and why,
  before launch.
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
