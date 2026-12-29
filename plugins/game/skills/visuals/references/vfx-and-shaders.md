# Real-time shaders, VFX, and combat readability

Shaders and VFX turn static geometry into responsive, living worlds — and they are also
a leading source of mobile overdraw stalls, shader compilation hitches, and cluttered
combat screens. Treat these patterns as starting guidance to tune on real hardware.

For PBR surface craft, see [materials](materials.md). For frame pacing and GPU
profiling, see [performance](../../test/references/performance.md).

## 1. Everyday gameplay shaders

- **Hit-flash:** brief (`40–80 ms`) emissive rim or tint override driven by a uniform so
  hits register unmistakably even over dark textures or particle bursts.
- **Dissolve:** noise threshold with a narrow glowing edge band for deaths, spawns, or
  materializing props; pair with subtle upward sparks so shapes vanish cleanly.
- **Fresnel / rim & selection outlines:** highlight interactive props, stealth targets,
  or active buffs cleanly without redrawing noisy full-screen post passes.
- **Vertex wind & water:** drive foliage sway, banners, and ripples in vertex shaders
  with phase offsets per instance so large crowds move organically at tiny CPU cost.

## 2. Mobile GPU precision and shader-variant hygiene

- **Watch `mediump` / `half` precision.** On mobile GPUs (Adreno, Mali, Apple TBDR),
  `half` floats lose accuracy quickly on large world coordinates, UV scrolling over long
  sessions, and power/noise math — causing banding, shimmering shadows, or stuck ripples.
  Keep world positions, time-accumulated UVs (or wrap time modulo a period), and depth
  math at full `float` / `highp`, reserving `half` for colors and unit normals.
- **Prune shader permutations.** Every extra static keyword/branch multiplies compile
  time, binary size, and first-use hitch risk. Combine small options cleanly, strip
  unused engine variants in builds, and warm common pipelines during loading screens.
- **Control overdraw.** Stacking many large translucent smoke, fog, or glow quads burns
  fill-rate fast on mobile tile-based GPUs. Prefer tighter mesh bounds around flipbook
  sprites (trim transparent corners!), opaque/alpha-clip meshes where soft edges are not
  needed, and cap simultaneous full-screen bloom/distortion layers.

## 3. VFX anatomy and readability layering

Give important effects a clear three-beat silhouette:

1. **Anticipation / telegraph:** clear shape and color warning *before* damage lands
   (ground ring, charge glow, muzzle glint).
2. **Impact / peak:** crisp `1–3` frame flash, directional spark cone, ring shockwave,
   synced with hit-stop, audio transient, and haptic peak.
3. **Follow-through / dissipation:** short fading trail, lingering smoke or embers that
   clear quickly so the next decision stays readable.

- **Layer by gameplay priority:** telegraphs and active hazards sit visually above
  player hits, which sit above ambient dust, leaves, and rain. If players cannot see an
  enemy attack through their own explosions, dial down player VFX opacity and lifetime.
- **CPU vs GPU particles:** use GPU particles for decorative crowds (sparks, rain,
  ash); use CPU/gameplay-tied emitters when particles need collision, deterministic
  replays, or exact pause/seek capture behavior.
- **Trails, ribbons, and flipbooks:** short weapon ribbons sell speed better than motion
  blur; compact sub-UV flipbooks give hand-crafted fire/smoke/splash silhouettes without
  spawning hundreds of overlapping sprites.
- **Physics-tied surfaces:** static maps read as cheap demos. Drive particles, terrain
  deformation, decals, and surface effects directly from actual physics collisions and
  velocities (see [@maxt3chno](https://x.com/maxt3chno/status/2137917203424911518)).
- **Camera and post polish:** replace rigid locked cameras with subtle camera inertia,
  filmic tone mapping, gentle depth of field, and velocity-based motion blur tuned so
  combat stays crisp on iGPU/web budgets.
