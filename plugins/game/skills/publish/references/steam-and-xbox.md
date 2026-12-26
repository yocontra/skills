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
  configure Steam Auto-Cloud with explicit per-OS save paths before launch.
- Steam Deck: full controller play with correct glyphs, text of at least 9 pixels at
  `1280×800`, crisp sleep/wake resume, a good default preset, and no external launcher to
  fight. Test Proton even if you do not ask for a badge, and check that any anti-cheat
  supports it.
- Next Fest can be entered once per game, before release, with a demo. Save it for when the
  demo is polished and the page already has followers.
- PC players expect remappable keys, any aspect ratio, borderless and exclusive windows,
  uncapped frame rates, and settings that do what they say.

## Xbox

- You ship through ID@Xbox: an agreement, a Partner Center account, then the Game
  Development Kit. Joining is free. Enrollment is the slow part, so start it as soon as Xbox
  is a serious option.
- Microsoft announced changes in December 2026 that relax concept approval and allow
  development on retail consoles. Read the partner portal for what applies to you.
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

PlayStation and Nintendo work the same way: apply, sign an NDA, get kits, certify. Allow
months, and consider a publisher or porting studio if the team has not done it before.
For regional ratings (such as Germany on Steam) and territorial licensing holds, see
[global distribution and regional rules](territories.md).

## Web

Itch and web portals are the fastest public test. Keep the first download small, start sound
on the first tap, handle a lost graphics context, and check the portal's rules on ads and
outside links.
