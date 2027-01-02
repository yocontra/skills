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

- **Stop invalid pixels before bloom.** One `NaN` or infinite pixel becomes a white blob
  after the glow pass, often on some GPUs only. Clamp the input of `pow`, `sqrt`, and
  divisions, square by multiplying, and replace any invalid pixel with a neighbor's color
  before bloom. Software renderers can hide the fault, so check on real GPUs.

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
- **Put the effect on the contact point.** Measure the gap between where the weapon touches
  and where the effect is drawn. Choose the slash angle in screen space so that it clears
  the legs and the health bar.
- **Sell weight with shape and timing, not size.** Keep a hit effect no larger than the body
  it strikes. Give defensive effects a clear outline and an ending, and thin large area
  effects where they cover a body.
- **Find the layer first.** Before you retune a cluttered effect, redraw the same frame with
  one layer hidden at a time. The flash often belongs to another system.
- **Keep emissive cores out of the grade.** A grade that calms scenery can turn flames and
  spells gray. Mask them, then compare the same frame.
- **CPU vs GPU particles:** use GPU particles for decorative crowds (sparks, rain,
  ash); use CPU/gameplay-tied emitters when particles need collision, deterministic
  replays, or exact pause/seek capture behavior.
- **Trails, ribbons, and flipbooks:** short weapon ribbons sell speed better than motion
  blur; compact sub-UV flipbooks give hand-crafted fire/smoke/splash silhouettes without
  spawning hundreds of overlapping sprites.
- **Physics-tied surfaces:** static maps read as cheap demos. Drive particles, terrain
  deformation, decals, and surface effects directly from actual physics collisions and
  velocities.
- **Camera and post polish:** add subtle camera inertia and filmic tone mapping first;
  treat depth of field and velocity motion blur strictly as optional, genre-dependent
  accents with an off switch (never as a substitute for strong lighting or readability).
