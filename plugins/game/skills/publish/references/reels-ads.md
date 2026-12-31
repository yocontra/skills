# Mobile game UA video ads (Reels, TikTok, Shorts)

Make `9:16` (`1080×1920`) video ads that **drive installs**, not mini-trailer montages.
Every winning performance creative shares three traits: **one clear install thesis**,
**unmistakable real gameplay with visible player agency**, and **frame-tight visual and
audio polish** inside platform safe zones.

For Apple Ads, Google App Campaigns, and `$10/day` Meta operations, see
[paid UA ops](paid-ua-ops.md). For `16:9` trailers and HTML5 MRAID playables, see
[trailers and playables](trailers-and-playables.md). For the post text, headlines, and
scroll hooks that ship beside the video, see [ad copywriting](ad-copywriting.md). For
store page conversion and keywords, see [ASO](aso.md).

## Contents

- [1. Install thesis first (competitor spy pass and creative brief)](#1-install-thesis-first-competitor-spy-pass-and-creative-brief)
- [2. Five proven studio archetypes (avoid one-size-fits-all)](#2-five-proven-studio-archetypes-avoid-one-size-fits-all)
- [3. Common failure modes to avoid](#3-common-failure-modes-to-avoid)
- [4. Stage marketing-fidelity gameplay (`?adMode=1` and synced taps)](#4-stage-marketing-fidelity-gameplay-admode1-and-synced-taps)
- [5. Tactile ASMR foley and voiceover audio](#5-tactile-asmr-foley-and-voiceover-audio)
- [6. Compose with HyperFrames (`reels_compose.ts`) and run `reels_check.ts`](#6-compose-with-hyperframes-reelscomposets-and-run-reelscheckts)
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
     (*aim and match*, *tap to calm guests*, *freeze and shatter the swarm*, *capture a
     creature in the real world*).
   - `honestClaim`: the promise the first 5 minutes of the shipped game actually delivers.
3. **Hard honesty gate — stem from the app (zero invented UI, fonts, or gameplay).**
   Before writing the brief or opening a video editor, inventory the actual app repo:
   - Real shipped font files (`*.ttf` / `*.otf`) for display headings and captions.
   - Real UI components (HUD bars, detail sheets, rarity badges, cards).
   - Real playable web/WebView scenes or builds (`dist/`, `*-scene.html`, simulator or
     device build) so you capture the app itself instead of recreating it in fake HTML
     or 2D canvas.
   - Real audio directory (music tracks and SFX files).
   List the real player loop and signature meta/retention feature (for example, core
   camera or match loop → progression reward → home-base/meta screen). If you cannot
   capture the game's actual core mechanic right now (for example, only standalone CGI
   cutscenes exist while real gameplay lives in a simulator or device build), **stop
   and capture real gameplay first**. Never invent fake mechanics, fake HUD pills, or
   fake scenes when the real app exists, and never omit the game's best/signature
   feature; misleading creatives trigger Day-0 churn and tank `ROAS`.

## 2. Five proven studio archetypes (avoid one-size-fits-all)

Different genres earn installs through different psychological mechanisms. Pick the
archetype that exposes your game's core thrill without relying on walls of text:

| Archetype | Length | Structure | Best for |
|---|---|---|---|
| **1. Continuous Single-Take + Tactile Cursor** | `8–15 s` | **1 uninterrupted camera**, visible animated touch hand + tap ripples synced to real inputs, rising danger or combo meter, `0–1` persistent hook bar | Arcade, management, cooking, sorting, cozy sims |
| **2. Honest Fail / Rage-Gap → Redemption** | `10–15 s` | Winnable setup → finger hesitates and makes an obvious blunder → red vignette + elastic `FAIL!` stamp + shake + buzzer → whip-cut into the real winning combo | Puzzle, shooter, match, tower defense |
| **3. Zero-to-God-Mode Progression Contrast** | `10–15 s` | Live **split-screen** (`WAVE 1` vs `WAVE 20` / `LV. 1` vs `LV. 50`) OR **2-act whip-cut** from weak overwhelmed start to screen-filling build + ability tap | Survivor-like, tower defense, RPG, idle |
| **4. Native UGC / Solo-Dev Voiceover** | `10–15 s` *(up to `20 s` organic Spark)* | One continuous conversational voiceover (`voiceovers` + ducked music + lower-safe `subtitles`) over real gameplay or phone-in-hand footage | Location/AR games, story games, indie launches |
| **5. High-Craft `2–3.5 s` Cinematic Hook → Gameplay Cut** | `10–15 s` | One real-frame-anchored Kling, Seedance, Veo 3.1, or Runway `.mp4` establishing shot (`2–3.5 s` max inside the paid cut) that hard-cuts straight into continuous real gameplay with visible control | Mid-core, action, boss-driven games |

*Keep paid Reels, Shorts, and TikTok cuts strictly within **`8–15 s` (`15 s` max)** —
use **`14–15 s`** whenever a game has both an exciting core loop AND a signature
meta/base-building payoff rather than cutting its best feature to hit `10 s`. Always
pick the **funnest, most kinetic** playable beat, and trim any optional AI cinematic
hook to **`2–3.5 s`** max before cutting into real gameplay.*

*Raw generator clip caps (`.mp4` only, anchored to real engine start/end frames —
pick the strongest current version available; never ask video models to invent HUD, UI,
text, or logos; trim the rendered clip to `2–3.5 s` inside the final paid cut):*

| Shot type | Model family (examples) | Strength / raw clip cap |
|---|---|---|
| Start-to-end combat or transition | Kling (Motion Control) | Holds character identity and heavy physics between explicit start/end frames |
| Multi-reference action hook | ByteDance Seedance | Raw clips `5–15 s`; keeps hero, props, and world coherent via `@image`/`@motion` references |
| Hero establishing shot | Google Veo | Raw clips `4–8 s`; crisp lighting and native audio via `/asset-gen:asset-gen` (`generate-video.ts --aspect 9:16 --resolution 1080p`) |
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

- **Real game first (UI, lighting, audio, fonts, mechanics):** capture the **shipped
  game's own lighting, real in-game UI, real shipped fonts, real audio assets, and
  real core loop** first. Never replace superior in-game UI with fake HTML overlay
  pills or docks, never fall back to generic system sans (`SF Pro` / `Inter`) when the
  game ships its own fonts, never distort lighting away from the actual game, never
  substitute synthetic foley when the repo has real game SFX and music, and never
  fixate on a narrow gimmick that misrepresents how the game actually plays. Removing
  fake HTML HUD does **not** mean shipping bare, silent raw gameplay — layer a real
  install hook, expressive voiceover (`tts_generate.ts`), game-font subtitles in open
  space (`hudAvoidY`), tactile agency (`touches` / camera punches), and the shipped
  brand end card over authentic gameplay.
- **Build an optional `?adMode=1` / promo-capture harness** in the game when you plan to
  ship repeated creative waves (strictly gated behind `?adMode=1` or a dev/ledger flag so
  normal player builds remain untouched). Use `?adMode=1` strictly to jump cleanly to
  the funnest real scene without degrading lighting parity, stripping good real UI, or
  faking mechanics. Always check active peer agents and make engine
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
  - **Deterministic CFR `30`/`60 fps` capture only (ban choppy screencasts and
    wall-clock screenshot loops).** Never stitch variable-rate CDP
    `Page.startScreencast` snapshots, and never run `waitForTimeout(33)` +
    `page.screenshot()` against a live real-time `requestAnimationFrame` clock
    (screenshot I/O takes `100–250 ms` of wall time, causing Three.js and WASM loops
    to jump and stutter between frames). Use one of two deterministic patterns:
    1. *Engine fixed-step clock* (for example the Exact engine's `clock("held")` + `advance(2)` +
       `draw(0)` + `barrier()` per `30 fps` frame, or Unity `Time.captureFramerate = 30`).
    2. *Browser virtual-clock shim* (`page.addInitScript` wrapping `performance.now`,
       `Date.now`, and `requestAnimationFrame` once assets load so
       `window.__stepFrame(1000 / 30)` advances simulation time by exact `33.333 ms`
       before every PNG/JPEG frame capture with zero wall-clock drift).
    Check unique non-duplicate frames across every continuous action shot before
    composing (`>= 95%` unique frames; `reels_check.ts` reports `gameplayDupRatio`).
  - **Trim Chromium startup frames:** Playwright `recordVideo` often emits 1–3 flat
    mid-gray frames at `0.0–0.2 s`. Trim `-ss 0.25` to `-ss 0.35` when converting
    every captured shot and visually inspect frame `0.0 s` plus every shot-cut boundary
    PNG before composing.
  - **iOS / Android native:** capture real simulator or device video with dense
    keyframes (`-r 30 -g 30`) so compositors seek cleanly.
  - **Unreal Engine deterministic portrait capture (`1080×1920`):**
    - *macOS viewport height clamp:* windowed `UnrealEditor` cannot exceed display
      height on macOS. Capture portrait natively with `-RenderOffScreen` and
      `FSceneViewport::SetFixedViewportSize(1080, 1920)` (or Movie Render Queue / an
      in-engine shot harness).
    - *Fixed-step CFR frames (ban wall-clock `ffconcat` screenshot scripts):* lock
      `FApp::SetUseFixedTimeStep(true)` (for example stepping `1/60 s` and saving every
      second frame for exact `30 fps` CFR, or `-UseFixedTimeStep -FPS=30 -DUMPMOVIE
      -MovieFolder=<dir> -MovieFormat=JPG -MovieQuality=95`). Wait for
      `FAssetCompilingManager::Get().FinishAllCompilation()`,
      `PipelineStateCache::NumActivePrecacheRequests() == 0`, and texture streaming to
      settle before capturing frames.
    - *Real mobile agency and clean HUD:* capture through a deterministic touch-input
      replay harness (or mobile touch preview) so on-screen prompts match mobile stores
      and logged thumb coordinates align 1:1 with `reels_compose.ts` `touches`. Watch
      for desktop builds that still render console/keyboard glyphs or transient
      objective-swap HUD and story subtitles — hide those before capturing mobile ads.
    - *Repo hygiene and shader warmup:* route `-UserDir` and `-abslog` into a temp
      directory so captures never dirty the game checkout. On fresh source builds,
      budget one-time cold-DDC shader compilation (`~15–20 min`); warm ZenLocal DDC
      captures drop to `~2–3 min` per shot.
    - *Mac launcher symlink and source-build hygiene:* `UnrealEditor` derives
      `ProjectDir` from its physical binary path, so launcher scripts resolving
      `/Users/Shared/Epic Games/UE_5.x` must use `pwd -P`. Before cloning Unreal from
      source, verify `>= 120 GiB` free disk, exclude non-host platforms in `Setup.sh`
      (`--exclude=Win64 ...`), delete `.git/ue-gitdeps` after sync, pass
      `-LeanDevDebugInfo` (`UE_LEAN_DEV_DEBUG_INFO=1`), and fall back to stock Xcode
      Clang (`UE_DISABLE_COMPILER_TOOLCHAIN=1 UE_REQUIRE_COMPILER_TOOLCHAIN=0`) when
      custom toolchains are unavailable.
    - *Real UE assets first:* pull shipped UMG `.ttf`/`.otf` fonts, `.ogg`/`.wav`
      audio, and store icon + word-mark straight from the repository.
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

- **Real game audio first; frame-locked foley beats wallpaper loops.** Pull real SFX
  and music directly from the game repository whenever they exist — real game sounds
  almost always beat synthetic replacements and preserve authenticity. Layer crisp
  close-mic impacts right on the interaction frame (taps, rising combo chimes, heavy
  hits, danger pulses, and a clear buzzer on `FAIL!`).
- **Voiceover generation (`tts_generate.ts`):** generate expressive spoken narration
  with zero external dependencies using Vertex AI Gemini TTS (`gemini-3.1-flash-tts-preview`),
  the Gemini API, or ElevenLabs:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/tts_generate.ts --out vo.mp3 \
  --voice Puck --direction "Energetic gamer, brisk natural pace" \
  --text "Watch this chain reaction clear the whole board!" --json
# Optional: --provider auto|vertex|gemini|elevenlabs, --model MODEL, --dry-run
# Audit an existing clip's pitch/energy spread without generating:
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/tts_generate.ts --analyze vo.mp3 --json
```

  Pair voiceover with genre-matched instrumental music (`generate-music.ts`), punchy
  custom SFX (`generate-sound-effect.ts`), and optional `2–3.5 s` trimmed AI opening
  hooks (`generate-video.ts --aspect 9:16 --resolution 1080p`) from the
  `/asset-gen:asset-gen` plugin scripts.
- **Zero-monotone VO & brand pronunciation check:** pick lively voices (`Puck`,
  `Zephyr`, `Fenrir`, `Aoede`) and direct an explicit emotional arc across lines (for
  example: intrigued → urgent → amazed → inviting). For coined or portmanteau titles,
  pass explicit phonetic guidance in `--direction` (or phonetic respelling in `--text`
  — for example, short for *apparition* as `"APP-uh-rish"`). `tts_generate.ts` supplies
  an expressive default direction, rejects flat/deadpan prompts (`monotone`, `deadpan`,
  `robotic`, `flat delivery`, `emotionless`), and reports `prosody` (`pitchStdSt`,
  `pitchRangeSt`, `energyStdDb`, `monotoneRisk`). Require **`prosody.monotoneRisk ===
  false`** (aim for `pitchStdSt >= 1.5` semitones) and **audition every generated VO
  clip** (including brand pronunciation!) before composing — regenerate any flat or
  mispronounced take immediately.
- **Voiceover mix (`voiceovers`):** keep spoken lines conversational and concise.
  `reels_compose.ts` automatically ducks the music bed under the voiceover using
  compression and normalizes the final master to **`-14 LUFS`**.
- **Muted-first visual clarity.** Even with great audio, most feed impressions start
  muted. Every beat must still read visually from cursor action, danger meters, stamps,
  and silhouettes.

## 6. Compose with HyperFrames (`reels_compose.ts`) and run `reels_check.ts`

Use **`reels_compose.ts`** (built on `bunx --bun hyperframes@0.9.33` + GSAP with
`CI=1` so headless macOS renders skip Spotlight `mdfind` desktop checks; Remotion or
custom FFmpeg pipelines work equivalently if you preserve the same safe-zone and
encoding contract):

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reels_compose.ts manifest.json \
  --out out_reel_1080x1920.mp4 --quality high --json
# Optional: --work-dir DIR, --dry-run (validate manifest & print layout checks)
```

Key compositor primitives and rules (see `reels_compose.ts --help` for full schema):

- **Creative brief (`brief`):** `{ thesis, archetype, coreVerb }` — warns on formulaic
  3+ faded caption montages with no agency.
- **Crisp cuts, split-screen, and camera moves (`enter`, `split`, `cameraMoves`,
  `shakes`):** defaults to `"cut"`, plus `"whip-left"`, `"whip-up"`, `"zoom-punch"`,
  `"crossfade"`; live split-screen panes with independent crops (`WAVE 1` vs
  `FULL BUILD`); punch-zooms, pans, and damped impact shakes.
- **Tactile touch indicator (`cursorStyle`, `touches`):** defaults to a double-ring
  `"touch-dot"` (optional `"hand"`) with press compression, smooth drags, pulsing
  `action: "hold"` rings, tap ripples, and auto-idle hide. Measure `(x, y)` directly on
  rendered `1080×1920` frames and hold the camera static during `"hold"` segments so
  reticles stay centered.
- **Single-take zero-splice rule:** record puzzle, match, or chain-reaction beats in
  **one continuous, unbroken physics take** — never splice mismatched captures mid-combo.
- **Safe box & vertical zoning (`x: 65..940 px`, `y: 270..1248 px`):** keep the live
  world full-bleed (`y: 200..1580 px`), park top pills/meters in `y: 270–395`, primary
  gameplay/taps in `y: 400–1100`, and subtitles (`subtitleStyle: "pill"` over busy
  scenes) in open frame space. Declare **`hudAvoidY: [[yMin, yMax], ...]`** for every
  in-game bar so `reels_compose.ts` warns on collisions automatically (along with
  overlapping `stamp`/`subtitle`/`meter` phrases or cuts outside `8–15 s`). Use
  `safeFrame: true` **only** as a fallback for landscape-only captures.
- **Typography & brand lockup:** pass both your shipped **`font`** (display face) and
  shipped **`captionFont`** (body/subtitle face) from the game repo, plus your shipped
  **`endWordmark`** (real logo SVG/PNG, never plain text fallback). Never use
  `-webkit-text-stroke` on video overlays (Chromium draws seams across internal glyph
  contours); `reels_compose.ts` renders outer-only shadow rings with
  `font-synthesis: none`. `reels_compose.ts` warns when `captionFont` is omitted on a
  manifest with subtitles or overlays, or when `>= 6 s` of gameplay has no voiceover,
  subtitles, overlays, or touch indicators.
- **Overlays (`header`, `pill`, `stamp`, `meter`, `beacons`, `dock`, `callouts`,
  `rewardCard`):** optional persistent hook pill, floating badges, elastic `FAIL!`/`WIN!`
  stamps, danger/progress meters, pulsing world-space target beacons, bottom card trays,
  floating pop callouts (`calloutStyle: "display"` for borderless genre type), and
  collectible post-win reward cards.
- **Audio mix (`voiceovers` + `music` + `sfx`):** trim silence (`-42 dB`) on TTS clips
  before setting `atSec`. `reels_compose.ts` normalizes each VO clip to **`-15.5 dB`**
  mean RMS, sets music to **`-14 dB`**, and sidechain-ducks music under speech. Target
  continuous gameplay audio (`>= -24 dB` RMS), loudest peak at the gameplay climax, and
  end-card `-4` to `-6 dB` below peak (`-14 LUFS`, `<= -1.0 dBTP`). Prefer escalating
  ASMR foley + driving music over chatty play-by-play TTS on fast arcade/puzzle ads.
- **AI video hook discipline (`2–3.5 s`):** keep `0–3 s` grounded in real gameplay
  unless art direction matches 1:1. When generating vertical hooks, omit `"9:16"` and
  `"phone"` from prompt text (pass `aspectRatio: "9:16"` and a negative prompt blocking
  bezels/text/watermarks). Icon-anchored `2–3 s` hooks cut via `"zoom-punch"` bridge
  app-icon identity directly into live play.
- **Live CTA end-card:** defaults to `endTransition: "flash"` (pure-white bloom +
  zoom-dissolve into a blurred live backdrop) with floating app icon, shipped
  `endWordmark`, one short `endLine`, pulsing `ctaText` pill (`"Play Free"`), optional
  right-flank `endCtaTap: true`, and `storeBadges` (`"both"|"ios"|"android"|"none"`) —
  all inside **`x: 65..940 px`, `y: 270..1248 px`** (clearing Meta top 14%, bottom 35%,
  left 6%, and TikTok's right `140 px` rail). Avoid repeating `"Free"` across adjacent
  lines.
- **Delivery spec:** `1080×1920`, H.264 `yuv420p`, exact `30 fps`, `-crf 17`, `-g 30`,
  full TV-range `bt709`, `-14 LUFS`, `+faststart`.

*(Skip `hyperframes preview` in agent sessions; inspect rendered video and sheets.)*

Run technical QA before human or critic review:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/reels_check.ts out_reel_1080x1920.mp4 \
  --sheet /tmp/reel_sheet.png --every 1.5 --min-sec 8 --max-sec 15 --json
# Optional: --no-loudness (for silent scratch renders during iteration)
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
