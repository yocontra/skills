# Money: what goes wrong

## Purchases

- One place decides what a player owns. With a server, let the server decide from store
  notifications, and have the app and the webhook share one path that grants each
  transaction once. Without one, use the store's verified entitlements on the device.
- "Unknown" is a third state next to "paid" and "free". Showing a paywall to a subscriber
  because the network was slow is worse than showing nothing.
- Tie purchases to a stable player id before the first one happens, or they stay on an
  anonymous account.
- Notifications come late, twice, and out of order. Read the current store state again
  before you take anything away.
- Buy exactly the offer that was shown, trial included. Take prices and periods from the
  store at run time, never from text in the app.
- Decide how production treats sandbox purchases. Beta builds buy in the sandbox, and so do
  Apple's reviewers, against your production server.
- Reviewers must be able to find every purchase, without a special location, account state,
  or hours of play.
- Test buy, cancel, pending approval, restore on a second device, refund, expiry, upgrade,
  and the app dying in the middle.

## Ads

- Rewarded ads are the ones players choose. Name the reward first, and grant it from the
  server's verification callback when it has value. Cap by day in a way that a changed clock
  cannot reset.
- Interstitials go between rounds, never in the first session, never twice in a row. Cap
  them per session and per day. Count a new player's ad-free time from the end of
  onboarding.
- Ignore taps for a moment after anything covers the screen, so that a game tap does not
  land on an ad.
- Put a timeout on load and on show, pause the game and its audio, and carry on whatever
  happens.
- Use the network's test ids in every build that is not in the store. Clicking your own
  live ads can close the account.

## Consent

There are two questions, the regional consent form and the platform's tracking permission.
Ask them in the order that the ad SDK's current guide gives, let each answer settle, then
start the SDKs and request ads. Do not let a timeout skip a question; that has cost apps their approval. A "no" means
non-personal ads or none, not a worse game. Match the ad content rating to the game's age
rating. The privacy labels in each store must cover what the SDKs do, not only your code.

Rules on external payment links, loot boxes, and children differ by store and country, and
they are changing. Check the current text for each market you sell in.
