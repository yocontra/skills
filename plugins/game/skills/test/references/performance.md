# Performance

Make the same picture cost less. Smoothness that comes from fewer pixels is not
optimization, and the player sees it.

[The bar](../../../shared/bar.md) sets the two hard rules: native resolution and even frame
pacing. [Native resolution by engine](native-resolution.md) lists the settings
that break the first one, several of them without telling you.

## Contents

- Measure first
- Spend less, look the same
- Modern culling stack
- Quality tiering, thermal adaptation, and soak testing
- Godot notes
- Three.js / WebGL Retina 2× notes

## Measure first

- Use a build and hardware like the player's, at native resolution, in the worst scene. An
  editor viewport, a debug build, or a software renderer gives numbers about something
  else; for a browser, confirm the GPU name.
- Capture frame intervals over real play, then judge them:
  `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/frame_times.ts <capture> --fps 60`
  (optional: `--column NAME`, `--process NAME`, `--warmup SECONDS`, `--json`). It reads
  PresentMon, the Unreal CSV profiler, or a plain list of milliseconds such as
  `requestAnimationFrame` deltas.
- With sync on, a frame at the cap hides how much room is left. Use GPU and CPU time per
  frame for that.
- Find which side is the limit before you change anything. A brief resolution
  drop that speeds it up means that pixels are the cost. That is a probe and not a fix; put
  it back.
- **Split fixed cost from pixel cost.** Time the GPU at two resolutions in the same scene and
  solve for the part that does not shrink. Shadows, lights, and geometry often sit there.
  Restore native, switch off one feature at a time to price it, and give each system a budget
  in milliseconds.
- **Counts work without a GPU; times do not.** In CI, count draw calls, shadow draws,
  triangles, active lights, and shader variants against a budget. Time frames on real
  hardware, and alternate old and new builds in one sitting on the same power source.
- **Compare with the first build too.** Many cheap additions add up. When a build feels
  "sluggish" at a good frame rate, also check input latency and added waits in
  [fights](../../gameplay/references/systems.md#fights).

If you cannot run the game, give the most likely causes in order with the measurement that
would confirm each, and do not claim a gain.

## Spend less, look the same

Take the largest measured cost first. Estimate the least time the hardware needs for it, such
as bytes touched ÷ memory bandwidth or pixels shaded ÷ fill rate. A large gap means wasted
work to remove; a small gap means the work itself must shrink. The usual places:

- **Pixels**: overdraw from foliage, particles, and glass; shadow cascades and lights that
  touch too much; many full-screen passes; costly shaders on things that fill the view.
- **Geometry and draws**: no instancing or batching, no LODs, triangles smaller than a
  pixel, objects off screen that still cast shadows.
- **CPU**: work every frame that could run on change, allocation that triggers garbage
  collection, physics and animation for things nobody sees. Four classic patterns (from
  *Game Programming Patterns*) pay off once profiling proves the bottleneck: **Object
  Pool** (reuse high-churn bullets, particles, voices instead of allocating), **Dirty
  Flag** (recompute derived transforms or stats only after mutation), **Spatial
  Partition** (uniform grid or quadtree/BVH instead of `O(n²)` proximity checks), and
  **Data Locality / Hot-Cold split** (keep per-frame active fields contiguous and move
  rarely read metadata like flavor text or loot tables aside).
- **Hitches**: shader compilation, texture upload, streaming, spawning. Move them behind a
  load or spread them across frames, and warm up what the player will meet. For shaders,
  look at PSO precaching in Unreal, variant stripping and warm-up in Unity, and async
  compile on the web.
  List every frame over `50 ms` in a recorded session and what ran in it. While the player
  moves, start background jobs only for what comes next.
- **Shadows that redraw for nothing**: in a scene where nothing moves, shadow draws should
  be near zero. Find what marks the scene as changed, such as vertex-shader wind.
- **Shader variants**: count them on a cold start. One feature in one shader can multiply the
  variants of every shader.
- **Memory**: textures larger than they ever appear or uncompressed on the GPU, and
  anything that grows with play time. Heat on a phone is also a budget, so run long enough
  to throttle.

Bake what does not move. Fake what nobody will look at closely. Cut what nobody would
miss, and check that with matched frames.

Re-measure after each change on the same path and revert what did not help. Stop on a cost
when it is near its estimate or three changes in a row gave no gain. When it still does not fit, bring the user a choice between specific features, with the cost of each in
milliseconds. Resolution is not on that list.

## Modern culling stack

Layer visibility tests from cheapest to finest. Stay conservative with correctness (a
false negative only draws extra geometry; a false positive makes something vanish in
front of the player) and aggressive with wasted work:

1. **Basic bounds:** enable back-face culling (`PSO` winding), run flat-array `SIMD`
   frustum culling (often faster than deep trees), and prefer **screen-size culling**
   (`pixels = 2 * radius / distance * screenHeight / (2 * tan(fov / 2))`) paired with
   dithered fade, `LOD`s, or impostors instead of hard distance pop-in.
2. **Occlusion (dense interiors and cities):** use two-pass `Hi-Z` depth-pyramid culling
   (Pass 1 draws last frame's visible set and builds current `Hi-Z`; Pass 2 tests the
   rest against this frame's `Hi-Z`, eliminating one-frame holes even on `90°` camera
   cuts) or portal / `PVS` culling for static room-and-doorway interiors.
3. **GPU-driven, cluster, and triangle culling (heavy scenes):** move visibility into
   compute culling with indirect draw (`ExecuteIndirect`), `64–128` triangle `meshlets`
   with bounding spheres and normal cones, and mesh-shader primitive culling
   (`SV_CullPrimitive` for back-face, near-plane, off-screen, and sub-pixel triangles
   snapped to the hardware sub-pixel grid).
4. **Light and shadow culling:** use tiled (`Forward+`) or `3D` clustered light lists,
   per-light screen/depth bounds, and per-cascade / per-light shadow-caster culling.

**Four ways culling breaks:**

- **Shadows:** never reuse the camera's visible list for shadow passes — off-screen
  casters still cast visible shadows.
- **Ray tracing and mirrors:** use softer bounds for acceleration structures and
  reflections so off-screen geometry stays visible in mirrors.
- **Animation and GPU wind:** expand bounds beyond bind pose so raised limbs or
  vertex-shader wind never pop out at screen edges (normal cones break the same way).
- **Debug freeze camera:** add a toggle that freezes the culling camera while flying
  around freely — working culling and broken culling look identical from the live
  camera.

## Quality tiering, thermal adaptation, and soak testing

Heat is sustained CPU, GPU, radio, or NPU load, not memory. Profile on real hardware:

- **Device quality tiering (preserve native resolution):** detect GPU/RAM tier on first
  launch and expose coherent `Low` / `Medium` / `High` / `Ultra` presets that scale
  **effect costs** (shadow cascades, foliage density, reflection updates, particle caps,
  LOD bias) while keeping native display resolution and gameplay readability intact.
- **Runtime thermal-state response:** monitor OS thermal signals (`ProcessInfo.thermalState`
  on iOS, `PowerManager.getCurrentThermalStatus()` on Android) and step down optional
  effect budgets gracefully *before* the OS hard-throttles clocks into sudden stutter.
- **Sustained soak and battery budgets:** 5-minute runs catch early spikes, while
  **20–30 minute sustained runs** expose steady-state mobile throttling (fix brightness,
  for example `50%`, and unplug the charger — charging phones warm on their own). Add
  **1–4 hour automated leak soak runs** for long-session/live-service builds and track
  battery drain (`%/hr` or Watts on mobile and Steam Deck).
- Compare active scenes (idle main screen, worst gameplay, menus) against a 5-minute
  background idle run to catch loops, timers, or GPS that keep running off-screen.
- On iOS, separate CPU, GPU, WebView/WebContent, and radio in Xcode Instruments (Energy
  Log, Time Profiler, Metal System Trace, Core Animation FPS), and verify zero frames per
  second are submitted while the screen is static.

Report before and after percentiles and hitches, hardware, resolution as rendered, what
each change saved, and any visible difference.

## Godot notes

One Godot 4 Forward+ project measured these, so confirm them on your version:

- Built-in `TIME` in a vertex shader marked the mesh as animated, and nearby lamps redrew
  their shadows each frame. Wind on a custom uniform stopped it.
- Shadow-atlas regions with a single tile made `OmniLight3D` lamps, which need two, redraw each frame.
- One shader that wrote `SSS_STRENGTH`, even as `0`, raised the variants built for every 3D
  shader. Wrapped diffuse light on skin replaced it.

## Three.js / WebGL Retina 2× notes

When tuning Three.js / WebGL scenes at native Retina 2×:

- Use `EffectComposer({ multisampling: 0 })` alongside `N8AOPostPass`; MSAA depth-buffer
  stalls can drop Retina 2× frame rates sharply (down to `~15 FPS`).
- Place `ToneMappingEffect` **before** `SMAAEffect(HIGH, COLOR)` + `FXAAEffect` so AA
  operates on final display contrast and eliminates `1 px` metallic/trim shimmer.
- Avoid toggling `PointLight.visible` or adding/removing lights at runtime (triggers
  shader compilation). Keep a fixed always-visible pool (`intensity = 0` when unused) and
  reassign lights to the nearest anchors.
- Throttle `shadowMap.needsUpdate` to `30 Hz` (`autoUpdate = false`), disable `castShadow`
  on distant skinned actors (`> 14–18 m`), stagger distant `AnimationMixer` updates
  (`1×`/`3×`/`6×` stride by actor index), share static `CanvasTexture`s for standby
  screens, and scale `PlaneGeometry` UVs proportionally on procedurally resized rooms.
- Extract repeated GLB sub-meshes (furniture, foliage, repeated props) into `InstancedMesh` with
  dirty-checked transform updates, and swap distant actors (`> 18 m` or wide overviews)
  to a coarse multi-mesh instanced LOD (for example, `100` instanced actors in one scene
  can halve draw calls from `2,164–3,379` / `25–28 FPS` to `944–1,052` / `53.5–60 FPS`).
- **Full-frame `renderer.info` counting:** because `info.autoReset` clears on every
  `render()`, multi-pass pipelines report only the final fullscreen quad unless you
  disable `autoReset`, call `info.reset()` before pass 1, read `calls` and `triangles`
  after the final composite, and restore `autoReset` in `finally`.
- **Layer-isolated secondary and reflection cameras:** assign unreflected decals,
  overlays, or light beams to a dedicated layer with `mesh.layers.set(UNREFLECTED_LAYER)`
  on each drawable child mesh (avoid `layers.enable()`, which leaves layer `0` visible
  to reflection cameras).
