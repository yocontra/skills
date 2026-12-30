# Game trailers, interactive playables, and code-driven motion

Beyond `9:16` paid Reels video ads, flagship launches often need a `16:9` trailer (Steam,
YouTube, press kit), interactive HTML5 MRAID playables (top-IPM mobile UA), or
deterministic code-driven motion graphics.

For `9:16` paid Reels/TikTok/Shorts UA ads, see [Reels ads](reels-ads.md). For paid
channel operations, Apple Ads, and Google App Campaigns, see
[paid UA ops](paid-ua-ops.md). For dramatic camera staging and in-engine cutscenes, see
[set pieces](../../visuals/references/set-pieces.md).

## Contents

- [Game trailers (Steam, YouTube, launch)](#game-trailers-steam-youtube-launch)
- [Interactive playable ads (HTML5 MRAID)](#interactive-playable-ads-html5-mraid)
- [Code-driven motion design (`renderAt(t)`)](#code-driven-motion-design-renderatt)

## Game trailers (Steam, YouTube, launch)

Adapted from [`Polden` Workshop](https://workshop.polden.gg/en/), a strong trailer is
**a story about the game, told in images** — answering what kind of game it is, what you
do with your hands, and what playing it feels like. Build the story before recording:

1. **Research:** write a compact Game Brief (positioning, audience, desired feeling,
   core loop). List raw hooks by category (world, mechanics, characters, conflict,
   intrigue, choice, wow, co-op) to spot missing gameplay verbs; filter every hook
   through the **genre experience**; document what the build can capture reliably.
2. **Narrative (cheap on paper):** base story logic on the core loop. Shape rhythm with
   **Contrast** (opposite states colliding), **Tension & Release**, and **Escalation**
   (denser game experience, not merely faster cuts — cut on spoken rhythm or
   alliteration when voiced). Write a 1–2 sentence **Game experience** (verbs and
   feelings, no feature lists), pick a **Concept** lens (cinematic, mock-documentary,
   dev diary, ironic TV spot), draft an outline + script with stills, and have a
   separate reviewer tear it apart before capturing.
3. **Production (Material → Narrative → Form → Experiments):** assemble a
   **`Textomatic`** first (timed text cards + music + scratch VO) to test pacing before
   capture. Capture against a coverage checklist (wide, close action, win, fail,
   reactions, UI on/off). Cut `Draft 2` -> pickup shots -> `Draft 3` -> final VO/SFX
   (for co-op, real player chatter or hybrid staged dialogue) -> localized and
   multi-aspect exports (`16:9`, `1:1`, `9:16`).

**Opening hook rule:** open on frame-1 motion with real gameplay visible within the
first **`3–5` seconds** (within `3` seconds for launch pages and App Previews; no long
studio logo cards or slow fades from black).

## Interactive playable ads (HTML5 MRAID)

Interactive **playable ads** are often top-IPM UA creatives for mobile puzzle, arcade,
and strategy games — especially for web-stack teams exporting a stripped-down vertical
slice directly from their core simulation:

- **Target `2–5 MB` single-file HTML5 bundle** with compressed/inlined assets and zero
  external network requests (ad networks block remote fetches).
- **Wire standard MRAID wrappers:** wait for `mraid.isViewable()` before starting audio
  or timers, route end-card CTA taps through `mraid.open()` (or the network's click
  helper), and support portrait + landscape resizing gracefully.
- **Pace `15–30 s` to CTA:** drop the player into a real core move within `1–2 s` with a
  subtle diegetic hand hint, deliver a quick juicy payoff, and offer a clean
  retry/install end-card. Keep gameplay honest and representative of the shipped app.

## Code-driven motion design (`renderAt(t)`)

When building deterministic HTML/Canvas/WebGL trailers, animated title cards, or motion
templates outside a live engine capture:

- **Deterministic seek contract:** expose a pure `renderAt(t)` function (zero wall-clock
  timers, zero unseeded randomness) driven by an external **`timing.json`** beat sheet so
  every audio hit, title pop, and cut renders identically on re-export.
- **Subject scale:** keep the hero subject **`>= 25%`** of the viewport width on mobile
  and social cuts so motion reads clearly on phone thumbnails.
- **Spring damping by material feel:**
  - `~0.3` — jelly / squishy playful pickups
  - `~0.5` — bouncy mascot / character reveals
  - `~0.6` — tactile toy / UI card snaps
  - `~0.7` — crisp logo / emblem settles
  - `1.0` — critically damped readable text (zero overshoot wobble)
- **Motion blur pass:** keep preview drafts sharp and fast (`1×`), then enable **`16×`
  sub-frame accumulation motion blur** on the final export for smooth whip pans and
  fast UI sweeps.
