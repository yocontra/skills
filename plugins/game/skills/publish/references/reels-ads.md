# Mobile game UA video ads (Reels, TikTok, Shorts)

Make `9:16` (`1080×1920`) video ads that **drive installs**, not mini-trailer montages.
Every winning performance creative shares three traits: **one clear install thesis**,
**unmistakable real gameplay with visible player agency**, and **frame-tight visual and
audio polish** inside platform safe zones.

For Apple Ads, Google App Campaigns, and zero-ATT Meta `CPP` attribution, see
[marketing, Reels, and UA](marketing.md). For the post text, headlines, and scroll hooks
that ship beside the video, see [ad copywriting](ad-copywriting.md). For store page
conversion and keywords, see [ASO](aso.md).

## Contents

- [1. Install thesis first (competitor spy pass and creative brief)](#1-install-thesis-first-competitor-spy-pass-and-creative-brief)
- [2. Five proven studio archetypes (avoid one-size-fits-all)](#2-five-proven-studio-archetypes-avoid-one-size-fits-all)
- [3. Common failure modes to avoid](#3-common-failure-modes-to-avoid)
- [4. Stage marketing-fidelity gameplay (`?adMode=1` and synced taps)](#4-stage-marketing-fidelity-gameplay-admode1-and-synced-taps)
- [5. Tactile ASMR foley and voiceover audio](#5-tactile-asmr-foley-and-voiceover-audio)
- [6. Compose with HyperFrames (`reels_compose.ts` v2.7) and run `reels_check.ts`](#6-compose-with-hyperframes-reelscomposets-v27-and-run-reelscheckts)
- [7. Mandatory agentic creative loop (Blind UA Critic Gate)](#7-mandatory-agentic-creative-loop-blind-ua-critic-gate)
- [8. Modular creative testing matrix and Meta Advantage+ diagnostics](#8-modular-creative-testing-matrix-and-meta-advantage-diagnostics)

## 1. Install thesis first (competitor spy pass and creative brief)

Do not open a video editor until you know **why a stranger would tap Install right now**.

1. **Run a quick competitor spy pass.** Check the longest-running active ads in your
   exact genre in the **Meta Ad Library**, **TikTok Creative Center**, and **Google Ads
   Transparency Center**. Longest active runtime in Tier-1 markets usually signals
   profitable spend. Note the opening shot length, cursor rhythm, fail or contrast beat,
   audio texture, and end-card style.
2. **Write a short creative brief before recording.** Put it right in your ad manifest
   (`brief`):
   - `thesis`: one sentence explaining the psychological pull (*why* someone installs).
   - `archetype`: which proven studio format carries that thesis (Section 2).
   - `coreVerb`: the single physical action a muted viewer understands in 2 seconds
     (*aim and match*, *tap to calm guests*, *freeze and shatter the swarm*, *catch a
     ghost on your street*).
   - `honestClaim`: the promise the first 5 minutes of the shipped game actually delivers.
3. **Hard honesty gate.** Audit the actual app source and screens first to list the
   real player loop and signature meta/retention feature (for example, camera photo →
   mini-game → ghost appears in photo → Sanctuary base-building) before writing the
   brief. If you cannot capture the game's actual core mechanic right now (for example,
   only standalone CGI cutscenes exist while real gameplay lives in a simulator or
   device build), **stop and capture real gameplay first**. Never invent fake mechanics
   over unrelated cutscenes, and never omit the game's best/signature feature;
   misleading creatives trigger Day-0 churn and tank `ROAS`.

## 2. Five proven studio archetypes (avoid one-size-fits-all)

Different genres earn installs through different psychological mechanisms. Pick the
archetype that exposes your game's core thrill without relying on walls of text:

| Archetype | Length | Structure | Best for |
|---|---|---|---|
| **1. Continuous Single-Take + Tactile Cursor** | `8–15 s` | **1 uninterrupted camera**, visible animated touch hand + tap ripples synced to real inputs, rising danger or combo meter, `0–1` persistent hook bar | Arcade, management, cooking, sorting, cozy sims |
| **2. Honest Fail / Rage-Gap → Redemption** | `10–15 s` | Winnable setup → finger hesitates and makes an obvious blunder → red vignette + elastic `FAIL!` stamp + shake + buzzer → whip-cut into the real winning combo | Puzzle, shooter, match, tower defense |
| **3. Zero-to-God-Mode Progression Contrast** | `10–15 s` | Live **split-screen** (`WAVE 1` vs `WAVE 20` / `LV. 1` vs `LV. 50`) OR **2-act whip-cut** from weak overwhelmed start to screen-filling build + ability tap | Survivor-like, tower defense, RPG, idle |
| **4. Native UGC / Solo-Dev Voiceover** | `10–15 s` *(up to `20 s` organic Spark)* | One continuous conversational voiceover (`voiceovers` + ducked music + lower-safe `subtitles`) over real gameplay or phone-in-hand footage | Location/AR games, story games, indie launches |
| **5. High-Craft `3 s` Cinematic Hook → Gameplay Cut** | `10–15 s` | One real-frame-anchored Kling, Seedance, Veo 3.1, or Runway `.mp4` establishing shot (`<= 3.5 s`) that hard-cuts straight into continuous real gameplay with visible control | Mid-core, action, boss-driven games |

*Keep paid Reels, Shorts, and TikTok cuts strictly within **`8–15 s` (`15 s` max)** —
pick the exact length that fits the story beat without padding dead air.*

*Optional AI cinematic hook models (`.mp4` only, anchored to real engine start/end
frames — pick the strongest current version available; never ask video models to invent
HUD, UI, text, or logos):*

| Shot type | Model family (examples) | Strength |
|---|---|---|
| Start-to-end combat or transition | Kling (Motion Control) | Holds character identity and heavy physics between explicit start/end frames |
| Multi-reference action hook (`5–15 s`) | ByteDance Seedance | Keeps hero, props, and world coherent via `@image`/`@motion` references |
| Hero establishing shot (`4–8 s`) | Google Veo | Crisp lighting and native synchronized audio via `generate-video.ts --aspect 9:16 --resolution 1080p` |
| Kinetic camera whip or VFX bridge | Runway Gen | Fast orbital tracks, zooms, and stylized transitions into real gameplay |

Prompt video models for **camera move, subject action, timing, and physics**, not style
adjectives. The anchored start frame already locks in palette, art direction, and design.

## 3. Common failure modes to avoid

- **Random clips + changing top captions:** stitching `3–4` short clips (`2–3 s` each)
  with `0.4 s` crossfades and pasting a new sentence on every cut resets viewer
  comprehension and forces text to explain drama the footage never earned.
- **Invisible player agency:** raw gameplay without a reticle or coordinate-synced
  touch hand + tap ripple reads like a passive screensaver instead of an interactive
  game.
- **Still images, frozen modals, or spec-dump end-cards:** never open on a PNG/JPG,
  freeze on a win screen, or dump `"60 LEVELS · 12 ROOMS · OFFLINE"`. Open on **frame 1
  already lit and moving** — frame 1 is the feed thumbnail.
- **Build clutter in frame:** hide debug overlays, build placement grids, cursor
  previews, tutorial banners, and pause menus before rolling capture.
- **Bait-and-switch mechanics:** exaggerating difficulty or fail tension is fine;
  advertising a mechanic that does not exist in the app destroys D1 retention.

## 4. Stage marketing-fidelity gameplay (`?adMode=1` and synced taps)

Top mobile studios rarely record an untouched production build hoping for a lucky take.

- **Build an optional `?adMode=1` / promo-capture harness** in the game when you plan to
  ship repeated creative waves (strictly gated behind `?adMode=1` or a dev/ledger flag so
  normal player builds remain untouched). Always check active peer agents and make engine
  edits inside an isolated worktree (for example `.claude/worktrees/ad-capture`), never
  inside a shared release checkout:
  - **Safe-box full-bleed `9:16` marketing camera (world vs. UI):** keep the live
    3D/2D play area filling **`y: 200..1580 px`** edge-to-edge so characters, tracks,
    and VFX stay big and chunky at phone scale — shrinking the *entire* world into
    `y: 270..1248 px` wastes `38–45%` of the frame on empty bottom floor, lawn, or void.
    Reserve the shared safe box (**`x: 65..940 px`, `y: 270..1248 px`**) for UI,
    meters, callouts, critical interactive tap targets, and end-card lockups. Cut dead
    margins in the camera itself — never patch cropped framing with synthetic blurred
    fill strips.
  - **Promo lighting & figure-ground contrast:** lift dim ambient floors into a readable
    mobile exposure band (mean brightness **`~85–125`**), dim distracting unused props, boost
    silhouette rim light and color separation (for example icy cyan vs. dark road,
    bright red urgency vs. calm green/teal), and enlarge hit/combo/shatter bursts so a
    muted viewer parses the scene on frame 1 at phone size.
  - **Visual cause-and-effect bridges:** make every player input visibly connect to its
    result on screen — keep dotted aim lasers and flying projectile trails bright, lock
    touch-drag reticles directly to the tip of traced gestures, give elemental towers or
    skills unmistakable silhouettes and status tints, and render visible energy beams,
    hit flashes, and stagger recoil on boss damage.
  - **Clean capture visuals:** hide clutter HUD, settings, currency spam, dev bars,
    build-placement tile grids, tutorial tips, and loose off-screen physics clutter
    (collect coins or particles cleanly instead of letting them roll off-screen).
  - **Zero-lull deterministic `?adScene=` choreography & hit-locked timing:** let
    capture scripts jump straight to tense openings, immediate first moves (holding the
    first item or ready to fire on frame 0 — cut multi-second walking/brewing
    downtime), clean fails, stacked waves, or near-finish cliffhangers at locked
    `60`/`30 fps`. **`?adMode=1` may tune camera framing, lighting, VFX legibility,
    and starting scenario only** — never add fake gameplay cheats (such as calming
    waiting guests, faking a win over raging targets, or hiding a silent HP leak
    during a "perfect hold"). Fire every combo/KO/reveal banner, meter drop, and SFX
    **AT or `+0.03 s` AFTER the actual visual impact frame** — never spoil an outcome
    `0.4–1.2 s` before the shot lands or the cascade finishes.
- **Capture native `>= 1080 px` footage (`20–24 Mbps`) and verify cuts:**
  - **Web / WebGPU / three.js:** if a build clamps `devicePixelRatio`, launch
    `chrome-headless-shell` at **`1440×2560 @ dpr=1`** (`24 Mbps` VP9) for tight
    `>= 1080 px` wide crops via `crop`, or **`1080×1920 @ dpr=1`** (`20 Mbps`). Verify
    `canvas.width >= 1080` and `canvas.height >= 1920` before recording. Slice long VFR
    WebM captures into short CFR `30 fps` beat clips (cropping odd heights like
    `2647 → 2646` to even for H.264 `yuv420p`). Serve with `COOP: same-origin` /
    `COEP: require-corp`, pass `--enable-unsafe-webgpu --use-angle=metal` (omit
    `--enable-features=Vulkan` on macOS Metal), and avoid blind `Escape` presses that
    open pause menus.
  - **Trim Chromium startup frames:** Playwright `recordVideo` often emits 1–3 flat
    mid-gray frames at `0.0–0.2 s`. Trim `-ss 0.25` to `-ss 0.35` when converting
    every captured shot and visually inspect frame `0.0 s` plus every shot-cut boundary
    PNG before composing.
  - **iOS / Android native:** capture real simulator or device video with dense
    keyframes (`-r 30 -g 30`) so compositors seek cleanly.
  - **Log exact player input coordinates (`events.json`).** Record `{ x, y, t, action }`
    for every scripted tap, click, or drag (plus real HUD state deltas such as gold,
    HP, or score), then transform `(x, y)` through your `crop` rectangle into
    `1080×1920` output coordinates so `reels_compose.ts` animates the touch ring and
    tap ripple on the exact pixel and frame the game reacts.
  - **Use exact shipping brand assets on the end card:** pull the live store/app
    icon PNG and shipped logo word-mark SVG/PNG straight from the app repository (never
    scratch variants or draft icon files) so ad-to-store visual continuity matches
    1:1.

## 5. Tactile ASMR foley and voiceover audio

Audio carries a huge share of thumb-stop and watch time:

- **Frame-locked foley beats wallpaper loops.** Layer crisp close-mic sounds right on
  the interaction frame: tap clicks, rising combo chimes, heavy shatter/impact hits,
  heartbeat pulses under rising danger, and a clear buzzer on `FAIL!`.
- **Voiceover generation (`tts_generate.ts`):** generate expressive spoken narration
  with zero external dependencies using Vertex AI Gemini TTS (`gemini-3.1-flash-tts-preview`),
  the Gemini API, or ElevenLabs:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/tts_generate.ts --out vo.mp3 \
  --voice Puck --direction "Energetic gamer, brisk natural pace" \
  --text "Watch this chain reaction clear the whole board!" --json
```

  Pair voiceover with genre-matched instrumental music (`generate-music.ts`), punchy
  custom SFX (`generate-sound-effect.ts`), and optional `4 s` real-frame cinematic
  opening hooks (`generate-video.ts --aspect 9:16 --resolution 1080p`).
- **Zero-monotone voiceover:** pick lively voices (`Puck`, `Zephyr`, `Fenrir`,
  `Aoede`) and direct an explicit emotional arc across lines (for example: intrigued →
  urgent → amazed → inviting). `tts_generate.ts` supplies an expressive default
  direction, rejects flat/deadpan prompts (`monotone`, `deadpan`, `robotic`, `flat
  delivery`, `emotionless`), and reports `prosody` (`pitchStdSt`, `pitchRangeSt`,
  `energyStdDb`, `monotoneRisk`). Require **`prosody.monotoneRisk === false`** (aim
  for `pitchStdSt >= 1.5` semitones) and **audition every generated VO clip** before
  composing — regenerate any flat take immediately.
- **Voiceover mix (`voiceover`):** keep spoken lines conversational and concise.
  `reels_compose.ts` automatically ducks the music bed under the voiceover using
  compression and normalizes the final master to **`-14 LUFS`**.
- **Muted-first visual clarity.** Even with great audio, most feed impressions start
  muted. Every beat must still read visually from cursor action, danger meters, stamps,
  and silhouettes.

## 6. Compose with HyperFrames (`reels_compose.ts` v2.7) and run `reels_check.ts`

Use **`reels_compose.ts`** (built on `bunx --bun hyperframes@0.9.33` + GSAP with
`CI=1` so headless macOS renders skip Spotlight `mdfind` desktop checks; Remotion or
custom FFmpeg pipelines work equivalently if you preserve the same safe-zone and
encoding contract):

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reels_compose.ts manifest.json \
  --out out_reel_1080x1920.mp4 --quality high --json
```

Key v2 compositor primitives:

- **Creative brief (`brief`):** `{ thesis, archetype, coreVerb }` — keeps every edit
  choice accountable (warns on formulaic 3+ faded caption montages with no agency).
- **Crisp modern cuts (`enter`):** defaults to `"cut"`, plus `"whip-left"`,
  `"whip-up"`, `"zoom-punch"`, and optional `"crossfade"`.
- **Live split-screen (`split`):** `direction: "vertical" | "horizontal"` with
  independent edge-to-edge panes, crops, divider bar, and safe-zone pills (`WAVE 1` vs
  `FULL BUILD`).
- **Camera moves and screen shakes (`cameraMoves`, `shakes`):** punch-zooms, smooth
  pans, and damped impact shakes on `#stage-wrap`.
- **Tactile touch indicator (`cursorStyle`, `touches`):** defaults to a high-contrast
  double-ring mobile `"touch-dot"` disc (avoiding cheap desktop glove cursors; optional
  sleek translucent `"hand"` SVG) rendered outside `#stage-wrap` at true `z-index: 60`
  above clickable pills and overlays, with press compression, smooth drag paths,
  sustained pulsing **`action: "hold"`** rings, expanding tap ripples, and automatic
  idle hide so it never sits parked over empty space. Measure target `(x, y)` pixels
  directly on rendered `1080×1920` frames and keep `#stage-wrap` static (no
  `cameraMoves` drift) during `action: "hold"` so reticles stay locked dead-center.
- **Single-take zero-splice rule:** for puzzle, match, or chain-reaction games, record
  every gameplay beat in **one continuous, unbroken physics take**. Never splice
  mismatched captures mid-combo — even one flipped piece color between frames kills
  blind-viewer trust immediately.
- **Layout & copy collision lint:** `validateManifest()` warns automatically when a
  `stamp` overlaps vertically with a concurrent `subtitle` (`< 180 px` apart), when a
  `subtitle` collides vertically with a concurrent `meter` (`< 140 px` apart), when a
  `subtitle` enters a declared **`hudAvoidY: [[yMin, yMax], ...]`** band (protecting
  in-game health, score, or patience bars), when a `subtitle` repeats an overlapping
  `meter.label` phrase (`"HOLD TO SEAL"` + `"Hold to seal!"`), or when estimated total
  duration falls outside **`8–15 s` (`15 s` max)**. Show each cue once in clean frame
  space.
- **HUD-free vertical zoning playbook (`x: 65..940 px`, `y: 270..1248 px`):**
  - Keep top pills and danger/HP meters in `y: 270–395`, primary gameplay and tap
    targets in `y: 400–1100`, and place **subtitles** (`subtitleStyle: "pill"` over
    busy scenes; clamped internally to `y: 282–1138`) in open frame space with zero
    HUD/bar overlap.
  - Declare **`hudAvoidY: [[yMin, yMax], ...]`** for every in-game health, patience,
    or score bar so `validateManifest()` flags collisions automatically.
  - **Trim leading/trailing silence** on generated TTS clips (`ffmpeg silenceremove` at
    `-42 dB`) before setting `atSec` in `voiceovers` so narration lands on the exact
    beat without dead pauses or overlaps.
  - Pair your exact shipped **`endWordmark`** (real logo PNG/SVG, never plain text fallback) on the
    end-card with a crisp, readable **`captionFont`** for subtitles. `reels_compose.ts` sets
    `font-synthesis: none` and uses weight `400` on `font` / `700` on `captionFont` so
    single-weight display fonts never smear with faux-bold. Do **not** use
    `-webkit-text-stroke` on video overlays — Chromium strokes overlapping internal
    contours inside variable/system fonts (cutting seams through letters like `A`).
    `reels_compose.ts` uses `"Avenir Next"` plus a 12-angle outer-only `text-shadow`
    ring (and `text-shadow: none` on filled pill callouts).
- **Full-bleed `1080×1920` default:** keep real gameplay full-bleed edge-to-edge and
  place only HUD, pills, stamps, subtitles, and end-card elements inside
  **`x: 65..940 px`, `y: 270..1248 px`**. Use `safeFrame: true` (rounded `856×856`
  card over a blurred live backdrop) **only as an opt-in fallback for landscape-only
  captures** that cannot render native `9:16`; boxing portrait gameplay into a square
  over blurred void wastes over half the screen and looks like a screen-record
  re-upload.
- **Diegetic motion overlays (`overlays`):**
  - `header`: one optional persistent top hook pill inside the safe zone.
  - `pill`: floating badge (`WAVE 1`, `FULL BUILD`, `COMBO 4×`).
  - `stamp`: auto-shrinking elastic `FAIL!` / `WIN!` / `BREACHED!` / `CALMED!` pop
    inside `x: 112..892` with optional red or gold vignette flash and automatic camera
    shake.
  - `meter`: animated progress or danger bar (`100% → 15%`, green → red) inside
    `x: 96..816` (`124 px` inside `SAFE.right = 940`, `264 px` clear of the `1080 px`
    right frame edge for TikTok's right rail).
- **World-space target beacons (`beacons`):** `{ atSec, dur, x, y, color, radiusPx,
  pillar }` for pulsing build-pad rings or vertical light pillars isolating a hero
  target on busy maps and arenas.
- **Mobile card / ability dock (`dock`):** `{ atSec, dur, y, cards: [{ label, cost,
  color, activeAtSec, spentAtSec }] }` for beveled bottom card trays showing what the
  player drags or activates.
- **World-space pop callouts (`callouts` & `calloutStyle`):** `{ atSec, dur, x, y, text, color, bg,
  risePx, scale }` for crisp floating gameplay feedback (`+100`, `x3 COMBO!`, `-40g`,
  `FROZEN!`). Set top-level **`calloutStyle: "display"`** to render borderless (non-pill)
  callouts in your manifest's display `font` (`font-weight: 400`, `font-synthesis: none`)
  so fantasy and Victorian games stay typographically unified with their end card.
- **Collectible reward card (`rewardCard`):** `{ atSec, dur, image, badge, title,
  subtitle, stat, accent }` for post-capture or post-level payoff cards with a spinning
  rarity aura, diagonal `#rc-sheen` foil sweep, portrait, title, and wide reward pill
  (eliminating dead chest-closing or post-win empty tails).
- **Audio strategy (pure ASMR vs. voiceover):** for fast arcade, puzzle, or tower
  defense ads, prefer **crisp escalating ASMR foley plus driving music** (with `0–2`
  short natural reactions max) over breathless multi-line AI play-by-play TTS. When
  using voiceover, pass expressive notes via `tts_generate.ts --direction "..."`, route
  clips through **`voiceovers` + `music` + `sfx`** (never a quiet pre-mixed master
  track) so `reels_compose.ts` normalizes every VO clip individually via
  `volumedetect` mean RMS + `alimiter` to **`-15.5 dB`** (avoiding FFmpeg's `< 3 s`
  single-pass `loudnorm` silence bug), sets static `music.gainDb` to **`-14 dB`** by
  default, and applies `sidechaincompress`
  (`threshold=0.015:ratio=8:attack=12:release=260`) under speech. End
  with a spoken brand CTA on the end-card cut, and match on-screen subtitles verbatim.
  Master the mix against an objective **`250 ms` RMS envelope**: keep gameplay
  continuous (`>= -24 dB` RMS, zero silence holes), lock the **loudest RMS peak** to
  the gameplay climax, and pull the end-card **`-4` to `-6 dB` below** the climax peak
  (`-14 LUFS`, `<= -1.0 dBTP`).
- **AI video hook discipline (`veo-3.1`):** opening with a prettier CGI or live-action
  cutscene that clashes with top-down or 2D gameplay drops blind UA scores by
  `~1.0–1.6` points due to bait-and-switch discontinuity and missing `0–3 s` player
  verb. Keep `0–3 s` grounded in real gameplay unless art direction, palette, and
  mascot match 1:1. When generating vertical Veo hooks, never write `"9:16"` or
  `"phone"` inside the prompt text (pass `aspectRatio: "9:16"` and an explicit
  `negativePrompt` blocking bezels, frames, text, and watermarks). **Icon-anchored
  `2–3 s` hooks** (padding the exact shipping `icon.png` into a matching `9:16`
  gradient backdrop as the Veo `start` frame, then cutting via `"zoom-punch"` into
  unbroken gameplay) bridge app-icon identity directly to live combat and eliminate
  end-card style shock.
- **Slick live CTA end-card:** defaults to **`endTransition: "flash"`** (pure-white
  specular radial bloom plus `#stage-wrap` zoom-dissolve into the end-card — avoid
  solid opaque flat colored flash walls, which read as washed-out or corrupted frames
  at `2.5 FPS`; `"crossfade"` optional) over a bright blurred live backdrop, outer-flank
  glow particles (clear of title and tagline text), a rotating glow ring, a floating swaying icon, your real shipped **`endWordmark`** logo (`max-height: 190px`,
  `max-width: 94%` inside the shifted `590 px` title band — always pass the real SVG/PNG logo
  art rather than plain text fallback; if using text fallback, pass `font` matching the app's
  **real locale and exact brand casing** with `font-synthesis: none`), one
  short human line (`endLine`),
  a continuously pulsing sheen `ctaText` pill (`"Play Free"`) ringed by an expanding
  **`#cta-ring`** ripple (`immediateRender: false`), an optional off-text animated CTA
  tap cue (`endCtaTap: true`, off by default — lands on the **right flank** of the pill
  so centered CTA copy stays 100% readable throughout the ripple), and authentic
  two-line store lockups (`storeBadges`: `"both"`, `"ios"`, `"android"`, or `"none"`)
  all inside **`x: 65..940 px`, `y: 270..1248 px`** (clearing Meta's top 14%, bottom
  35%, left 6%, and TikTok's right `140 px` rail). Avoid repeating `"Free"` across
  adjacent lines (pair `"Available on iPhone and Android"` with `"Play Free"`).
- **Delivery spec:** `1080×1920`, H.264 `yuv420p`, exact `30 fps`, `-crf 17`, `-g 30`,
  full TV-range `bt709`, `-video_track_timescale 15360`, `-14 LUFS`, `+faststart`.

*(Skip `hyperframes preview` in agent sessions; inspect rendered video and sheets.)*

Run technical QA before human or critic review:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reels_check.ts out_reel_1080x1920.mp4 \
  --sheet /tmp/reel_sheet.png --every 1.5 --json
```

`reels_check.ts` checks `9:16` framing, resolution, H.264/`yuv420p`, `bt709` tags,
keyframe gap (`-g 30`), `30 fps` drift, low bit-rate blur (`< 1.5 Mbps`), static or
frozen spans (`>= 2.0 s` fails), audio sync (`<= 0.05 s`), `+faststart`, frame-1
non-blackness, and `-14 LUFS` loudness, drawing Meta dead zones (red), TikTok's right
rail (cyan), and the shared safe box (green).

## 7. Mandatory agentic creative loop (Blind UA Critic Gate)

`reels_check.ts` exiting `0` only proves the file is technically valid — **not** that
anyone will install the game. Before presenting finished ads to the operator:

1. **Spawn a fresh, completely blind critic subagent** with zero prior context. Pass
   **only** the rendered `reel.mp4` (`frames` at **`2.5 FPS`** + `audio`, so sub-second
   whips, shakes, ripples, and CTA pulses do not slip between sampled frames) — withhold
   the manifest, brief, game name, goals, and the debug `reel_safe_zones.png` overlay
   (so red/cyan QA rectangles never contaminate the creative critique).
2. **Require blind mechanic identification first.** The critic writes one sentence
   stating what game and core mechanic it thinks it watched *on mute*.
3. **Score 6 install-driving gates (`1–10` each):**
   1. **Blind mechanic clarity** (`0–5 s` muted).
   2. **Narrative cohesion & anti-formulaic craft** (one thesis, no random clips or
      changing caption chatter).
   3. **Visual polish & slickness** (tight framing, pixel-aligned cursor, juicy FX,
      zero clutter, zero dead frames).
   4. **Install pull** (genuine psychological urge to tap Install right now).
   5. **Audio-visual lock** (frame-tight foley, VO ducking, punchy impact).
   6. **End-card & store continuity** (iconic, uncluttered, honest to footage).
4. **Enforce strict pass/reject thresholds:** **PASS** only when **every gate `>= 7.5`**
   and the **average `>= 8.0`**. Otherwise **REJECT** with timestamped root-cause
   defects.
5. **Fix root causes and re-test blind.** Re-stage, re-capture, re-align cursor taps,
   tighten pacing, or switch archetypes — then send the new cut to a **fresh blind
   critic** (up to 3 rounds). Never tweak superficial copy when the underlying footage
   is weak.
6. **Upstream escalation gate.** If two blind-critic rounds stall below `6.0/10` on
   mechanic clarity, visual slickness, or install pull, **stop polishing
   post-production overlays** — fix the upstream footage and brand assets instead:
   - Build a dedicated `?adMode=1` capture harness in the game repo (true full-bleed
     `9:16` marketing camera with zero blurred side bars, compact safe-zone HUD parked
     above combat rather than over portals/tracks, legible high-contrast bubbles and
     visible panic states, clean non-whiteout VFX, and deterministic fail → climax
     choreography).
   - Check **paid-Reels structural limits**: match the app icon to the actual hero
     characters and tone (icon/gameplay mismatch drives store-page bounce), prefer
     one cohesive art style over jarring map/CGI/mascot jumps (cohesion beats raw
     spectacle), and treat synthetic AI TTS as a ceiling against `$50k/day` ads
     (record real human voiceover, UGC, or pure diegetic sound design for scale).
   - Anchor a `3 s` real-frame cinematic hook (`Archetype 5`) into continuous
     gameplay only when the visual identity matches 1:1.

## 8. Modular creative testing matrix and Meta Advantage+ diagnostics

Once an archetype passes the Blind Critic Gate, scale variations cheaply by pairing
**`3–5` opening `0–3 s` hooks** × **`2` bodies** × **`2` CTA end-cards** (start lean
at **`$10/day` per game**, `2–3` hooks per ad set so each reaches learning volume — see
[paid UA ops](paid-ua-ops.md)). Route iOS traffic to a dedicated, keyword-free App Store
Custom Product Page (`CPP`) for zero-ATT attribution, and tag Android links for Play
Install Referrer (`utm_content`).

| Metric | Formula | Target | If low, fix |
|---|---|---|---|
| Hook Rate (thumb-stop) | `3-sec plays / impressions` | `>= 30%` | Replace `0–3 s` opening hook |
| Hold Rate | `ThruPlays (or 15 s views) / 3-sec plays` | `>= 20–25%` | Fix body pacing, clarity, or cursor agency |
| Outbound CTR | `outbound clicks / impressions` | `>= 1.0%` | Sharpen payoff, contrast, and CTA end-card |
| IPM | `installs / (impressions / 1000)` | Genre-relative | Check ad-to-store continuity (`CPP` / icon / shots) |

- **Graduate winners into Meta Advantage+ App Campaigns** once hook, hold, IPM, and
  downstream D1/D7 retention beat baseline. Refresh `2–3` new hook variants every
  `1–2` weeks as frequency climbs and IPM drops `25%+` from peak.
- **Owner spend boundary:** agents generate ads, run QA and Blind Critic passes, and
  upload paused drafts (`status=PAUSED`) via the Meta Marketing API. Activating live
  spend or changing live daily budgets requires the owner's explicit word or
  pre-approved caps.
