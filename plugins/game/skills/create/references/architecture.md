# Game architecture, scene lifecycle, and saves

A strong default is to keep rules, progression, economy, and save state separate from
rendering, input, audio, and platform SDKs. That boundary makes games testable without a
GPU, portable across engines and stores, and easy to automate with bots and deterministic
captures.

For multi-game chassis layout, see [portfolio flywheel](flywheel.md). For localization
architecture, see [game and store i18n](i18n.md).

## Contents

- [1. Headless simulation boundary](#1-headless-simulation-boundary)
- [2. Fixed-timestep loop and render decoupling](#2-fixed-timestep-loop-and-render-decoupling)
- [3. Scene load and async disposal lifecycle](#3-scene-load-and-async-disposal-lifecycle)
- [4. Crash-safe saves and cloud sync](#4-crash-safe-saves-and-cloud-sync)
- [5. Multiplayer and netcode choices](#5-multiplayer-and-netcode-choices)
- [6. World streaming, asset validation, and modding](#6-world-streaming-asset-validation-and-modding)
- [7. Gameplay and performance patterns (earn them when pain appears)](#7-gameplay-and-performance-patterns-earn-them-when-pain-appears)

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
- **Pose-copy interpolation and contact separation.** Copy (never reference-alias)
  previous pose fields before every fixed tick, drive both mesh and follow camera from
  the same `alpha = accumulator / dt` (wrapping yaw deltas along the shortest arc),
  never feed interpolated visual poses back into physics, and snap both poses and
  camera on respawns or teleports. For rigid-body contacts, split positional overlap by
  inverse mass even when separating, compute impact damage from **closing speed** along
  the contact normal (never raw travel speed), and apply per-pair damage cooldowns
  *without* skipping collision resolution.

## 3. Scene load and async disposal lifecycle

Reloading a level or retrying a run is where leaks accumulate fastest.

- Pair every allocation (`texture`, `buffer`, `material`, `audio node`, `event listener`,
  `timer`, `abort controller`, `physics body`) with an owner scope that tears it down on
  scene exit.
- Use generation counters or `AbortSignal`s for async loads so a cancelled scene load
  does not write into the newly active scene.
- **Promise-cached asset loading and instance isolation.** Resolve asset URLs against
  the game base URL so builds work under portal subdirectories. Store each in-flight
  `Promise` in the cache *before* `await` so simultaneous spawns trigger one decode, and
  verify promise identity inside `.catch()` before deleting so a late failure never
  evicts a newer replacement load. Clone cached scene hierarchies per placement (in
  `three.js`, use `SkeletonUtils.clone` for skinned characters), and clone shared
  materials before mutating them.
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
zero; for live rooms up to `32` players or tile-based lobbies, use Cloudflare Workers +
SQLite Durable Objects (with optional Wasm physics); for MMO scale (`> 32` concurrent) or
rollback/turn-based details, see [multiplayer](multiplayer.md).

## 6. World streaming, asset validation, and modding

- **Large worlds & open scenes:** use additive chunk/zone streaming with `HLOD`s for
  distant silhouettes, **time-sliced async instantiation** (spreading spawns across
  frames to prevent traversal hitches), and **floating-origin rebasing** (shifting the
  world origin when the camera drifts past `~5,000–8,192` units, or enabling
  double-precision coordinates, to avoid `float32` vertex/physics jitter).
- **Density & `200 m × 200 m` slice before scaling `100×`:** a huge map alone is not an
  open world. Place a meaningful Point of Interest (`POI`) within `~30 s` of travel
  (never stretch empty terrain). First build one small village, one forest zone, one
  hidden interior/cave, `~5` autonomous `NPC` characters, `3` interconnected quests, a
  day/night cycle, and **persistent delta saves** — verify that leaving and returning
  preserves every opened door, moved item, and `NPC` state before expanding the world.
- **Delta persistence & load-order-independent chunks:** give interactive objects
  stable semantic IDs (for example `cell:-2:5/door:east`), never instance IDs or
  sibling-numbered paths. Save only explicit state deltas (binary serialization for
  high-volume entities), capture on chunk unload, and restore on load. Derive per-cell
  RNG from `(world_seed, coords, stable_domain_salt)` using floor division so negative
  coordinates match across adjacent edges; keep collision residency wider than visual
  culling, build chunk replacements off-tree, and swap atomically with rollback on
  failure.
- **Streaming & engine placement tiers:** stream chunks off the main thread and commit
  on the main thread; partition collision and pathfinding per active chunk (never one
  giant world mesh or global A*); never move static occlusion meshes at runtime; bake `CSG` out
  before export. On Unreal, start from the Open World template (`World Partition` +
  `OFPA` + single runtime grid + `Data Layers` + `HLOD`), place hero assets by hand,
  pre-bake trees/rocks, and generate only grass-class detail on GPU via partitioned
  `PCG`. On Unity, lock terrain size and persist `TerrainData` before writing splat
  maps, erode raw height noise, and route roads with slope-aware A*.
- **Read-only world map & paused director map editors:** keep world, quest, and travel
  systems authoritative while the map stores only stable IDs (`region_id`, `marker_id`,
  `visibility_predicate`, fog revision) with idempotent reveals. Run browser/in-engine
  map editors in a paused director preview (`production source -> editor document ->
  isolated draft -> validated export -> reviewed integration`) validating schema,
  bounds, plane coordinates, and duplicate IDs with zero live save or combat mutations.
- **Automated asset-import validation:** catch asset bloat before late bundle audits —
  check triangle/bone/material-slot budgets, power-of-two textures, color-space tags
  (linear masks vs sRGB albedo), channel packing, and orphaned unused assets in CI.
- **Modding / UGC basics (PC & sandbox):** keep game content in data-override layers so
  mods patch tables cleanly without editing core code. Sandbox any user scripting, and
  remember iOS and console store rules generally restrict downloading executable code.

## 7. Gameplay and performance patterns (earn them when pain appears)

Patterns carry abstraction cost: during a throwaway prototype, write direct, simple code
and get the data structures right first. Introduce a pattern below (from
[*Game Programming Patterns*](https://gameprogrammingpatterns.com/) by Robert `Nystrom`)
only when coupling, state growth, or measured frame time actually hurts.

- **State machine scaling ladder.** Start with a flat tagged enum; when states multiply,
  split orthogonal concerns into **concurrent `FSM`s** (locomotion vs. weapon), share
  transitions in a **hierarchical `FSM`** (`OnGround` handling jump/duck for substates),
  or use a **push-down stack automaton** when temporary states (modals, interrupts) must
  return to the prior state.
- **Command pattern.** Reify actions as typed command objects so player input, AI
  agents, deterministic replays, remapping, and puzzle undo all flow through one seam.
- **Double buffer for simulation ticks.** When actors read each other's state inside the
  same fixed tick, read from the previous snapshot and write to the next buffer so
  update order never causes hidden determinism bugs.
- **Type Object and Flyweight.** Favor a single entity type referencing data-defined
  descriptors (`Breed`, item/enemy tables, shared immutable terrain) over deep OOP
  subclass trees (`FireGoblin`, `IceGoblin`). Tables balance, mod, and serialize cleanly.
- **Event queue coalescing.** When decoupling across frames, aggregate duplicate
  simultaneous events (for example, playing only the loudest of ten identical hit sounds
  in one tick) — without turning the queue into a hidden global variable bus.
- **Singleton caution.** Avoid global singletons that hide coupling and break parallel
  test isolation; pass dependencies explicitly (or limit lookup to one narrow service
  boundary).

For the matching CPU and memory patterns (**Object Pool**, **Dirty Flag**, **Spatial
Partition**, **Data Locality / Hot-Cold split**), see
[performance](../../test/references/performance.md).
