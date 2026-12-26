# Steam and Xbox

## Steam

- The fee is $100 for each game, returned after $1,000 in adjusted gross revenue. Identity,
  bank, and tax checks can take up to 30 days.
- Two waits, which can overlap: 21 days from the fee to release, and at least two weeks
  with a public coming-soon page. Reviews of the page and the build take several more
  working days each. Submit the page first and leave room for one failed review.
- Reviewers install through Steam and press Play. Every platform and feature you ticked must
  work, and the game must match its page.
- The page needs a full set of capsule and library images. They are drawn for each size,
  not cropped, because the small capsule is what most people ever see.
- Set up depots, a private beta branch, and cloud saves early. Test the installed game on a
  clean PC with no developer tools.
- Steam Deck: full controller play with the right button glyphs, text of at least 9 pixels
  at 1280x800, a good default configuration, and no launcher to fight. Test Proton even if
  you do not ask for a badge, and check that any anti-cheat supports it.
- Next Fest can be entered once per game, before release, with a demo. Save it for when the
  demo is good and the page already has followers.
- PC players expect remappable keys, any aspect ratio, borderless and exclusive windows,
  uncapped frame rates, and settings that do what they say.

## Xbox

- You ship through ID@Xbox: an agreement, a Partner Center account, then the Game
  Development Kit. Joining is free. Enrollment is the slow part, so start it as soon as Xbox
  is a serious option.
- Microsoft announced changes in December 2026 that relax concept approval and allow
  development on retail consoles. Read the partner portal for what applies to you.
- The base GDK and its samples are public. The console extensions and their documents are
  under NDA, so keep them out of public repositories and issue trackers.
- Builds are certified against the Xbox Requirements. Most failures are about the platform
  and not the game: suspend and resume, a controller that disconnects, a switched user or
  profile, lost network, full storage, wrong terms or glyphs. Build these in from the start.
- Series S sets the budget. Get one real level running on it before you commit to the port.
- The Microsoft Store on PC is a separate and smaller job. Play Anywhere joins the two
  when saves and purchases work on both.

PlayStation and Nintendo work the same way: apply, sign an NDA, get kits, certify. Allow
months, and consider a publisher or porting studio if the team has not done it before.

## Web

Itch and web portals are the fastest public test. Keep the first download small, start sound
on the first tap, handle a lost graphics context, and check the portal's rules on ads and
outside links.
