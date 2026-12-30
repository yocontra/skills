# QA harnesses, headless capture, and bot simulations

Test rules fast with no renderer, capture repeatable frames on every engine, profile real
hardware into `frame_times.ts`, and let automated bots play thousands of runs to catch
crashes, dead ends, and dominant-strategy balance bugs.

For frame-rate budgets and stutter analysis, see [performance](performance.md). For
native resolution rules, see [native resolution](native-resolution.md). For Unreal
agent-editor specifics, see [Unreal](../../create/references/unreal.md).

## 1. Engine-agnostic deterministic test contract

Expose two minimal hooks in dev/QA builds (and strip/guard them out of production):

1. **Headless simulation runner:** executes fixed-step ticks from a fixed RNG seed and
   input script with zero GPU or window, outputting final state and JSONL telemetry.
2. **Deterministic seek / step hook:** jumps or steps to exact times/states (for example,
   `?t=<seconds>` on web or a debug deep-link/command on native) with no wall-clock
   timers or unseeded randomness, so screenshots and video cuts match identically.

Confirm cross-platform determinism by comparing replay state hashes across targets when
your architecture relies on it.

## 2. Engine capture and profiling playbooks

| Engine / target | Headless run & capture | Real-device frame-time capture -> `frame_times.ts` | Common pitfall |
|---|---|---|---|
| **Web / 3D / 2D** | Playwright with GPU flags, `--mute-audio`, and a TTS-disable guard (for example `?notts=1`); deterministic clock; offline loopback test for service-worker bundles | Performance trace / `requestAnimationFrame` deltas exported as JSON `[ms, ...]` | Software rasterizers stall WebGPU; omitting `--mute-audio` + TTS guard blasts WebAudio/`speechSynthesis` during CI; dark moody rooms can trip naive black-frame luminance checks (measure lit world regions) |
| **Unity** | `-batchmode -nographics -runTests` for rules; scripted Play-mode capture for visuals | Android GPU Inspector / Perfetto / Xcode Instruments / Unity Profiler CSV | IL2CPP code stripping removes reflection-only types only in release builds — smoke-test IL2CPP before shipping |
| **Godot** | `godot --headless --script <runner>` for logic/bots; Vulkan/GLES3 capture for visuals | Frame-time JSON export from runtime overlay or Android `SurfaceFlinger` | Test GLES3 compatibility renderer on budget Android devices, not only Vulkan desktop |
| **Android (any engine)** | Physical phones over USB or wireless `adb -s <serial>`, or emulator with host GPU / `-gpu lavapipe` (Mesa Vulkan) and `-no-snapshot` cold boot | `adb shell dumpsys SurfaceFlinger --latency <layer>` (filter pending `INT64_MAX` rows); `dumpsys thermalservice` and `dumpsys battery` for real thermals | SwiftShader stalls Vulkan swap buffers; long-running emulators stall dev bundle downloads |
| **iOS (any engine)** | Actual hardware iPhone via **Xcode Device Hub** + `xcrun devicectl` + Xcode MCP (`DeviceInteraction*`), or headless `simctl boot` simulators per screen size | Xcode Instruments Core Animation / Metal frame timestamps and `MetricKit` (real device only) | Simulators hide Jetsam RAM limits and thermals; Device Hub swallows scripted `idb` simulator taps while open |

## 3. Automated bot and balance simulations

Run three simple bot personas across thousands of seeded games:

- **Random bot:** picks valid random inputs — exposes crashes, NaNs, soft locks, and
  unreachable states.
- **Greedy bot:** picks the highest immediate reward — exposes dominant one-note
  strategies and runaway economies.
- **Careful bot:** plays cleanly with simple heuristics — proves every level/run is
  winnable and maps the `p50`/`p95` clear-time curve.

Emit one JSON object per run (`JSONL`):
`{ "bot": "careful", "seed": 42, "win": true, "crash": false, "durationSec": 84, "turns": 31, "dominantActionShare": 0.42, "maxRewardDroughtSec": 18 }`.

As an optional helper, you can summarize balance regressions with `sim_stats.ts`:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/sim_stats.ts ./bot-runs.jsonl \
  --max-crash 0 --min-careful-win 0.8 --max-dominant-share 0.85 --json
```

Use the spread across bots to spot balance problems, never to tune fun to a robot. Keep
human playtests for feel and difficulty satisfaction.

## 4. Multiplayer network chaos and load QA

When shipping live multiplayer, test impaired networks before players do (for example,
Linux `tc netem`, macOS Network Link Conditioner, or a local proxy):

- Inject **1–10% packet loss**, **50–300 ms latency**, **jitter**, and packet
  **reordering/duplication** — confirm client prediction/reconciliation stays playable
  and never teleports infinitely or grants double rewards.
- Simulate **Wi-Fi ↔ cellular handoff** and brief full drops (`5–20 s`) to verify clean
  reconnecting states and seat recovery.
- Emit periodic **state-checksum comparisons** between server and clients during bot
  matches to catch silent desyncs early.
- Run **multi-bot room/server load tests** to measure CPU tick headroom, memory curve,
  and egress bandwidth per concurrent player before launching paid traffic.

## 5. Geometry overlap and entity-cardinality stress checks

- **Renderer-free 3D overlap / Z-fighting test:** check procedural walls, lintels, trims,
  and doorways for positive 3D volume intersection
  (`ox > 1e-4 && oy > 1e-4 && oz > 1e-4`) across layout sizes — catches procedural
  Z-fighting in under `100 ms` before rendering a single frame.
- **Entity cardinality and live rebuilds:** test `0`, `1`, and `100+` dynamic entities in
  one space. Linear 1D room growth can break camera `far`, fog, lighting, and walk paths;
  verify 2D grid scaling, proportional UVs and lighting anchors, and actor collision safety
  across live world rebuilds.
- **Headless Linux CI stability:** set `ALSOFT_DRIVERS=null` when running OpenAL/SDL
  builds on machines without audio hardware, and cap concurrent browser test suites (for
  example, `2` at a time) so parallel launches do not starve first-tap or screenshot
  timeouts.
