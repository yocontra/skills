# Steam and Xbox

## Steam

- The fee is $100 for each game, returned after $1,000 in adjusted gross revenue. Identity,
  bank, and tax checks can take up to 30 days.
- Two waits, which can overlap: 21 days from the fee to release, and at least two weeks
  with a public coming-soon page. Reviews of the page and the build take several more
  working days each. Submit the page first and leave room for one failed review.
- Automate depot uploads and private beta branches with Steamworks CLI (`SteamCMD` plus
  app/depot VDF scripts) so every candidate reaches a clean test machine reproducibly.
- Reviewers install through Steam and press Play. Every platform and feature you ticked must
  work, and the game must match its page.
- Draw the full capsule and library set for each size (header, small, main, vertical,
  library hero and logo); never crop one image across ratios, because the small capsule is
  what most people see.
- Wire Steam Input API for native button glyphs (Xbox, DualSense, Switch, Steam Deck) and
  configure Steam Auto-Cloud with explicit per-OS save paths in Steamworks via harness
  browser (read back saved settings; depot uploads stay on SteamCMD).
- Steam Deck: full controller play with correct glyphs, text of at least 9 pixels at
  `1280×800`, crisp sleep/wake resume, a good default preset, and no external launcher to
  fight. Test Proton even if you do not ask for a badge, and check that any anti-cheat
  supports it.
- Next Fest can be entered once per game, before release, with a demo. Save it for when the
  demo is polished and the page already has followers — see [Steam GTM](steam-gtm.md)
  for wishlist velocity, tags, capsules, and discount/bundle cadence.
- PC players expect remappable keys, any aspect ratio, borderless and exclusive windows,
  uncapped frame rates, and settings that do what they say.

### Steam pre-review rejection checklist

Before pressing **Submit for Review** (see
[@IndieDevGiulio](https://x.com/IndieDevGiulio/status/2137626726033244482)):

- At least **5 real gameplay screenshots** (never tag concept art as gameplay).
- No prices written in the store description.
- No awards or review quotes inside **"About This Game"**.
- Every advertised feature on the store page is live in the submitted build.
- Every listed language is actually implemented in the build.
- Every achievement can be unlocked.
- Release build uploaded (not a debug build).
- Submit the page at least **7 business days early** — add extra buffer when review
  queues slow down.

## Xbox

- You ship through ID@Xbox: an agreement, a Partner Center account, then the Game
  Development Kit. Joining is free. Enrollment is the slow part, so start it as soon as Xbox
  is a serious option.
- Microsoft has moved to relax concept approval and allow
  development on retail consoles. Inspect the partner portal via a signed-in browser
  session (pause only at login/2FA) for what applies to you.
- The base GDK and its samples are public. Console extensions and their documents are under
  NDA, so keep them out of public repositories and issue trackers.
- Build core Xbox Requirements (`XR`) in from the slice, since most certification failures
  are platform behavior rather than gameplay:
  - suspend and resume (Quick Resume) with audio, timers, and network recovered cleanly;
  - mid-play controller disconnect pause prompt and clean reconnect;
  - switched user or profile, signing out cleanly without cross-contaminating saves;
  - offline and constrained-network recovery;
  - save storage quota limits and cloud save conflict resolution;
  - exact Xbox glyphs and platform terminology.
- Series S sets the memory and frame budget. Get one real level running on it before you
  commit to the port.
- The Microsoft Store on PC is a separate and smaller job. Play Anywhere joins the two
  when saves and cross-entitlement purchases work on both.

## PlayStation, Nintendo Switch, Epic Games Store, and catalogs

- **PlayStation (PS4/PS5):** apply for Partner access, sign the NDA, and budget months
  for kits and Sony **TRC** certification. Plan Trophy/Platinum structure, DualSense
  haptics/adaptive triggers (with an intensity toggle), PS4→PS5 cross-gen entitlements,
  and regional submissions (SIEA / SIEE / SIEJ).
- **Nintendo Switch / Switch 2:** use the Nintendo Developer Portal and build for
  **Lotcheck** early — test **docked vs handheld** performance/resolution profiles,
  smooth transitions between single Joy-Con, split Joy-Con, Pro Controller, and touch,
  and Nintendo's A/B confirm-cancel button layout. eShop visibility relies heavily on
  timed launches, wishlists, and disciplined sale windows.
- **Epic Games Store & PC alternatives:** Epic offers an 88/12 revenue share (check
  current self-publishing checklists and First Run promo terms); multiplayer games
  shipping on Epic alongside other PC stores typically need **Epic Online Services
  (EOS)** crossplay support. Consider GOG for DRM-free PC releases where the audience fits.
- **Subscription & curated catalogs (Apple Arcade, Game Pass, PS+, Netflix):**
  - *Apple Arcade:* forbids IAP, ads, and third-party tracking while expecting Game
    Center, iCloud, and Family Sharing support.
  - *Game Pass / PS+ / Netflix:* evaluate minimum guarantees vs royalty/cannibalization
    trade-offs and plan post-catalog DLC or expansion add-ons where supported.

For regional ratings (such as Germany on Steam) and territorial licensing holds, see
[global distribution and regional rules](territories.md).

## Web and social platforms

Itch, Poki, CrazyGames, YouTube Playables, and Discord Activities are fast zero-install
channels with tight initial payload budgets (`< 10–25 MB`). See
[web game portals](web-portals.md) for SDK lifecycle hooks, ad pauses, external-link
restrictions, and Butler CLI uploads.
