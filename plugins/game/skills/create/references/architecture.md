# Game architecture, scene lifecycle, and saves

A strong default is to keep rules, progression, economy, and save state separate from
rendering, input, audio, and platform SDKs. That boundary makes games testable without a
GPU, portable across engines and stores, and easy to automate with bots and deterministic
captures.

For multi-game chassis layout, see [portfolio flywheel](flywheel.md). For localization
architecture, see [game and store i18n](i18n.md).

## 1. Headless simulation boundary

- **One source of truth.** Put rules, physics queries, AI, scoring, economy, and win/loss
  transitions inside pure, deterministic modules (or a native core library). Rendering,
  HUD, and platform adapters only read snapshots and emit player commands.
- **UI dispatches intents instead of mutating rules directly.** Buttons emit typed
  intents (`start_run`, `buy_upgrade`, `claim_reward`); the simulation validates
  preconditions, deducts cost, and updates state atomically.
- **Explicit phase state machines.** Whenever a screen, match, loading flow, paywall, ad
  pod, or cutscene would need three or more booleans, model it as a single tagged phase
  enum with tested transitions so soft locks cannot happen.
- **Clear FFI / bridge contracts.** When crossing between languages (for example, native
  sim to game engine or WebView), prefer versioned typed structs or fixed schemas,
  validate UTF-8 boundaries and bounds, and surface decode errors instead of swallowing
  them.

## 2. Fixed-timestep loop and render decoupling

- **Accumulator with clamped delta.** Step game logic at a fixed tick (a common default
  is `60 Hz` / `16.667 ms`), clamp raw frame delta (for example `<= 0.1 s` to prevent
  spiral-of-death after stalls or OS sleep), and interpolate transforms for display at any
  refresh rate.
- **Stepped dev clock.** Let QA and capture harnesses advance the simulation by exact
  ticks with a fixed RNG seed. Aim to strip dev clock hooks from production builds and
  check for their absence before release.
- **Decouple HUD from world passes.** Keep UI sharp at physical display pixels regardless
  of scene effects, camera shake, or any optional PC upscaler setting.

## 3. Scene load and async disposal lifecycle

Reloading a level or retrying a run is where leaks accumulate fastest.

- Pair every allocation (`texture`, `buffer`, `material`, `audio node`, `event listener`,
  `timer`, `abort controller`, `physics body`) with an owner scope that tears it down on
  scene exit.
- Use generation counters or `AbortSignal`s for async loads so a cancelled scene load
  does not write into the newly active scene.
- Verify reload hygiene by cycling `menu -> level -> retry -> menu` 10+ times and
  confirming memory and listener counts flatten instead of climbing.

## 4. Crash-safe saves and cloud sync

| Concern | Pattern |
|---|---|
| Local atomic writes | Write alternating A/B slots (`save-a`, `save-b` by `generation % 2`) with checksum/temp-rename; on load, pick the highest valid `generation` |
| QA isolation | Suppress save writes during automated playtest or replay modes so tests do not clobber real player progress |
| Schema migrations | Carry `schemaVersion` from build 1; write pure `vN -> vN+1` migrations and validate invariants (clamping or rejecting out-of-range values) on decode |
| Compact cloud payloads | Keep cloud-save blobs small (for example, `<= 8 KiB` canonical serialized progress) for reliable iCloud, Play Games, and Steam Cloud sync; verify `normalize()` is idempotent |
| Conflict resolution | Avoid silently overwriting newer progress with a stale device: merge monotonically where safe (max unlocked stage, union earned cosmetics, sum distinct claims by id), let the server win for paid entitlements, and offer a clear choice if two divergent runs cannot merge safely |

## 5. Multiplayer and netcode choices

Pick the model before building gameplay systems — retrofitting multiplayer later is close
to a rewrite. Default to offline / single-player whenever possible so server COGS stay
zero; when live rooms fit `<= 32` players or tile-based lobbies, run Cloudflare Workers
+ SQLite Durable Objects (with optional Wasm physics). See [multiplayer](multiplayer.md)
for the full tier table, Durable Objects pitfalls, and MMO guidance.

- **Turn-based / async social:** server-authoritative REST/RPC with idempotent action IDs
  and optimistic local previews.
- **Small real-time lobbies (`<= 32` players) or tile worlds:** one SQLite Durable Object
  per room/tile with lazy startup, Wasm physics when needed, and zero idle cost.
- **Fast co-op or 1v1 action:** rollback netcode with deterministic fixed-step simulation
  and input delay tuning.
- **Large competitive / MMO (`> 32` concurrent):** regional dedicated servers with spatial
  sharding, interest management, client prediction, and snapshot interpolation.
- **Offline-first fallback:** handle flaky mobile connections gracefully (queued retries,
  clear `reconnecting` phase, no lost rewards).

## 6. World streaming, asset validation, and modding

- **Large worlds & open scenes:** use additive chunk/zone streaming with HLODs for
  distant silhouettes, **time-sliced async instantiation** (spreading spawns across
  frames to prevent traversal hitches), and **floating-origin rebasing** (shifting the
  world origin when the camera drifts kilometers away to avoid `float32` vertex/physics
  jitter).
- **Automated asset-import validation:** catch asset bloat before late bundle audits —
  check triangle/bone/material-slot budgets, power-of-two textures, color-space tags
  (linear masks vs sRGB albedo), channel packing, and orphaned unused assets in CI.
- **Modding / UGC basics (PC & sandbox):** keep game content in data-override layers so
  mods patch tables cleanly without editing core code. Sandbox any user scripting, and
  remember iOS and console store rules generally restrict downloading executable code.
