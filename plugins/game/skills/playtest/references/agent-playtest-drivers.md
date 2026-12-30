# Agent playtest drivers

Engine-agnostic playbooks for driving a running game build, capturing real evidence, and
cleaning up afterward. Use the strongest driver available for the target platform; never
substitute source inspection or an unlit editor preview for a real build frame.

For deeper performance profiling and native resolution checks, see
[performance](../../test/references/performance.md) and
[native resolution](../../test/references/native-resolution.md).

## Contents

- [1. Web builds (Playwright / `CDP`)](#1-web-builds-playwright-cdp)
- [2. iOS Simulator, Xcode Device Hub (physical iPhone), and Android (`adb`)](#2-ios-simulator-xcode-device-hub-physical-iphone-and-android-adb)
- [3. Unreal (`-AgentEditor` low-spec fork)](#3-unreal--agenteditor-low-spec-fork)
- [4. Unity and Godot](#4-unity-and-godot)
- [5. Quantitative checks on captured output](#5-quantitative-checks-on-captured-output)
- [6. Evidence capture hygiene](#6-evidence-capture-hygiene)

## 1. Web builds (Playwright / `CDP`)

Drive the served production or preview build (not only a bare unit test) in a real
Chromium browser with GPU acceleration enabled when available. Pass `--mute-audio` and
a TTS-disable guard (for example `?notts=1`) in automated runs so WebAudio or
`speechSynthesis` never stalls or blasts CI hosts.

- **Inputs:** send real mouse moves, clicks, wheel events, keyboard `keydown`/`keyup`
  holds (not instant synthetic callbacks), and touch taps/swipes via Playwright touchscreen
  or `CDP` `Input.dispatchTouchEvent`.
- **Viewports and native `DPI`:** test at least one phone portrait size (for example,
  `390x844`, `deviceScaleFactor: 3`), one desktop size (`1280x720` or `1920x1080`,
  `deviceScaleFactor: 2`), and TV landscape (`1920x1080` viewed at across-the-room scale)
  when the game targets those screens. Compare canvas backing-store `width`/`height` with
  `clientWidth * devicePixelRatio` and `clientHeight * devicePixelRatio` in the running
  page to confirm native resolution.
- **Errors and logs:** attach listeners for `console` (`error` and `warning`), `pageerror`,
  failed network requests (`4xx`/`5xx`), and WebGL/WebGPU context loss before navigation.
- **Screenshots and clips:** save full-size `PNG` frames at `FTUE` beats, gameplay peaks,
  failure/retry, and UI states. Record short video clips (`recordVideo` or `CDP` screencast)
  for motion, animation, `hitstop`, and transition timing.
- **Frame-time sampling:** record `requestAnimationFrame` deltas inside the page across
  warm gameplay (skip the first few seconds of shader compile / load) and save JSON
  `[ms, ...]` for `frame_times.ts`. Note software renderers (SwiftShader) clearly so
  their timings are never mistaken for real GPU budgets.
- **Deterministic hooks (Pass 2 only):** when the game exposes `?t=<seconds>` or a
  stepped-clock debug hook, use it to grab identical before/after frames and consecutive
  sequence frames for `flicker.ts`. Do not use debug shortcuts in Pass 1 blind play.

## 2. iOS Simulator, Xcode Device Hub (physical iPhone), and Android (`adb`)

### Physical iPhone (`Device Hub` / `xcrun devicectl` / Xcode MCP)

- Use **Xcode Device Hub** (replaces standalone `Simulator.app` in Xcode 27+) to run,
  stream, and drive an actual hardware iPhone when attached.
- One-time phone setup: trust the computer and enable iOS 16+ **Settings -> Privacy &
  Security -> Developer Mode** (restart when prompted) so the device appears in
  `xcrun devicectl list devices`. Pass `-allowProvisioningUpdates` to `xcodebuild` when
  building locally to a physical device without an existing profile.
- Drive and inspect hardware directly with `xcrun devicectl device install app`,
  `xcrun devicectl device process launch`, `xcrun devicectl device info displays`, and
  Xcode MCP (`DeviceInteractionStartWorkspaceSession`, `DeviceInteractionInstallAndRun`,
  `DeviceInteractionSynthesize`, `DeviceInteractionEndSession`). Pair with Xcode
  Instruments or MetricKit for real-device GPU, RAM, and thermal telemetry.

### iOS Simulator (`xc-mcp` / `simctl` / `idb`)

- Boot a clean simulator matching the target screen class (phone, tablet, or foldable
  size) and install the built `.app`.
- **Xcode 27 pitfall:** Device Hub's input daemon swallows scripted `idb` simulator
  taps while Device Hub is open. Boot simulators headless via `xcrun simctl boot <udid>`
  when driving scripted `idb` simulator runs; reserve Device Hub for physical iPhones
  or live visual inspection.
- Launch cold (`xcrun simctl launch <udid> <bundle-id>`), drive real taps, drags, and
  swipes via `xc-mcp` UI actions or accessibility hierarchy, and capture screenshots with
  `xcrun simctl io <udid> screenshot <path>.png`.
- Test lifecycle edges: send to background, lock/unlock or resume, rotate orientation,
  trigger memory warnings where supported, and confirm state, audio, and layout survive.
- Capture crash reports and system logs (`simctl spawn <udid> log show ...` or device
  console). Treat simulator frame rate and memory numbers as smoke checks only — real
  devices govern thermals, Jetsam limits, and touch ergonomics.

### Android (`adb` / emulator / physical device)

- Drive real physical Android phones over USB or wireless `adb` using
  `adb -s <serial>` with the same commands as an emulator. For clean cold emulator runs,
  boot with `-no-snapshot` (host GPU or `-gpu lavapipe` for Vulkan fallback). Install
  the release/preview `.apk` and verify installed download size against the `800 MB`
  mobile ceiling in [the bar](../../../shared/bar.md).
- Drive real input via `adb shell input tap`, `swipe`, `keyevent`, and orientation
  toggles. Capture full-resolution screenshots (`adb exec-out screencap -p > shot.png`) and
  short clips (`adb shell screenrecord --time-limit 15 /sdcard/play.mp4`).
- Pull `adb logcat -d` for runtime errors, `ANR`s, missing audio assets, and crashes, then
  clear/save the slice tied to the run.
- Sample real-device frame pacing with
  `adb shell dumpsys SurfaceFlinger --latency <layer>` (filtering pending `INT64_MAX`
  timestamps) and export frame deltas as JSON for `frame_times.ts`. On physical phones,
  also read thermal and battery telemetry with `adb shell dumpsys thermalservice` and
  `adb shell dumpsys battery`.
- On foldables, sweep closed, half-open both directions, and fully open in both
  orientations, including folding mid-match.

## 3. Unreal (`-AgentEditor` low-spec fork)

Use the low-spec Unreal fork described in [Unreal](../../create/references/unreal.md).

- Launch `-AgentEditor` and drive it via its JSON command interface or `MCP` server: load
  the target map, enter play, send key/stick inputs, query scene state, and capture exact
  frames after shaders finish compiling.
- Enable the presets required for materials, particles, and imports before blaming missing
  visuals on the game assets.
- Do not judge lighting, sharpness, or visual quality from the editor's low-quality flag
  or un-cooked preview viewport; compare against the real device profile with
  `r.MobileContentScaleFactor = 0` so native resolution is preserved.
- Use headless commandlets for soak runs and build/log/crash triage rather than visual
  critique.

## 4. Unity and Godot

### Unity

- Drive Play-mode scenes through an editor `MCP` bridge or scripted input harness to
  capture full-size `Game` view screenshots at target aspect ratios and real frame-time CSVs.
- Run `-batchmode -nographics -runTests` for rules, save migrations, and headless soak bots
  (not for visual or feel claims).
- Smoke-test an `IL2CPP` release build on target hardware before clearing `P0`/`P1` bugs;
  reflection stripping and packed audio failures often hide in Mono editor play.

### Godot

- Drive gameplay captures using the matching renderer (`Vulkan` or `GLES3` compatibility
  for budget Android) via an `MCP` bridge or scripted input driver.
- Run `godot --headless --script <runner>` for deterministic logic checks and soak loops.
- Capture a packaged export on target hardware alongside editor play so shader stutter,
  missing import presets, and input map gaps surface early.

## 5. Quantitative checks on captured output

Run these bundled scripts against your captures and project before finalizing Pass 2:

```bash
# 1. Judge frame pacing (exits 0 in budget, 1 over budget)
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/frame_times.ts ./playtest-out/frames.json --fps 60 --json
# Optional: --column NAME, --process NAME, --warmup SECONDS

# 2. Catch flicker, Z-fighting, and LOD pops in consecutive steady-step PNG frames
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flicker.ts ./playtest-out/seq/ --out ./playtest-out/flicker --threshold 12

# 3. Scan source/config for below-native resolution settings (text only — also check runtime)
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/native_res_lint.ts <project_dir> --json
```

Confirm each finding visually on the full-size image. Intentional flashes, sparks, or
muzzle strobes are valid `flicker.ts` hits that you can note and dismiss.

## 6. Evidence capture hygiene

- **One run folder:** write artifacts under a timestamped directory (for example,
  `playtest-<YYYYMMDD-HHMM>/`) with `pass1/`, `pass2/`, `logs/`, and `frames.json`. Name
  files with sequence order and beat (`01-cold-boot.png`, `02-ftue-first-move.png`,
  `06-death-retry.png`).
- **Keep frames sharp:** always capture native full-size images; scaled-down thumbnails hide
  blur, aliasing, text clipping, and `DPI` scaling defects.
- **Label the build honestly:** record build hash/version, platform, OS, viewport, pixel
  ratio, renderer backend, and whether the run used software rendering or a simulator.
- **Never confuse previews with shipped builds:** editor low-quality viewports, headless
  renders, and software rasterizers cannot prove visual polish or frame-rate compliance.
- **Clean up when done:** stop local dev servers, emulators, simulators, proxies, and bot
  processes started for the run. Delete test saves, device dumps, and unused raw frames
  while keeping the small cited evidence set (or remove the entire temp folder if the
  caller asks).
