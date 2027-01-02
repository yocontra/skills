# Nature, light, and atmosphere

Players know what trees, water, and daylight look like, so these give a scene away first.
Judge them in motion and in the background, where nobody has checked.

## Contents

- [Light](#light)
- [The render pipeline](#the-render-pipeline)
- [Air](#air)
- [Trees and plants](#trees-and-plants)
- [Water](#water)
- [Fire, smoke, and particles](#fire-smoke-and-particles)

## Light

- Decide what the light says before you place it: where the eye goes, what time it is, how
  safe this feels. Then choose one key and give it a reason to be there.
- Let shadows be dark. Even fill is the most common cause of a flat scene. Check the values
  on a grayscale thumbnail: the subject should still read.
- Contrast of warm and cool gives depth. Bounce light carries the color of what it hit.
- Everything needs contact: soft occlusion where things meet, and a shadow under each
  foot. Scale and soften ground shadows with jump height so players read altitude at a
  glance, and keep one consistent shadow direction.
- Bounce light can be baked, from probes, or live. Choose by what moves, then hunt for
  light leaks in corners, under doors, and indoors at noon.
- **Directional irradiance probe volumes for moving actors.** Bake static diffuse direct
  and indirect light *without* albedo so surface color stays independent. Pair the bake
  with a `3D` probe grid (`Data3DTexture` on web) encoding dominant direction, strength,
  tint, and ambient from 6-hemisphere diffuse receivers so moving actors pick up local
  bounce from sun into shade. For switchable fixtures, bake a linear indirect-only
  difference pass scaled with the live light so the off-state leaves zero residual glow.
- Set exposure and tone mapping early and leave them alone. Grade last, and lightly. Bloom,
  grain, lens dirt, and depth of field hide weak work and rarely fix it; keep depth of
  field and motion blur optional (with an off switch) so gameplay stays readable.
- Fix hero or brand color drift in the **material**, never by tinting the key light (that
  shifts the whole scene). Before committing to a look, compare three lighting setups side
  by side on one beat frame.
- **Use light to direct attention.** When a fight or key moment starts, move the brightest
  existing light onto it and dim the ground around it, before you add a lamp. On a route,
  lay pools at crossings and steps ahead of the player. Hold the average brightness of the
  frame, and fade lamps over about half a second so that none pops on in view.
- **A character too dark to read:** switch off each light and correction in turn to find the
  cause, then lift only the dark tones near that character. A global fill flattens the scene.
- **Shadow faults:** tune bias against both detached shadows and striped surfaces, and
  check that screen-space occlusion does not print a shifted copy of a character on the
  floor.
- If the game outputs HDR, give players a calibration screen and check the SDR version by
  itself.
- Choose antialiasing by its faults: smear and ghosts behind moving things for temporal
  methods, sparkle on shiny detail for the others. Look at it in motion.

## The render pipeline

When a whole game looks cheap, look here before you remodel anything. The same plain
shapes can go from embarrassing to cinematic when the pipeline is right:

- image-based light from an HDRI, so that metal and glass have a world to reflect
- physically based materials with real normal and roughness detail
- contact shadows and ambient occlusion
- reflections that match the scene: probes, screen space, planar, or traced
- depth in the air, then filmic tone mapping
- temporal antialiasing at full resolution, with light bloom and motion blur last

- **Offscreen target `MSAA` and reflection fidelity.** Canvas antialiasing alone misses
  offscreen render targets. Query format sample counts (`getInternalformatParameter` in
  `WebGL2`) before requesting `4×` `MSAA` on color and depth targets — or render at
  `2×` and down-sample rather than silently dropping mirrors or reflections to half
  resolution. Keep linear `HDR` targets through compositing and tone-map once at the
  end.

Treat it as one system and apply it to every object, because one old material beside the
new ones looks broken. Add the parts one at a time and keep each one only if it earns its
frame time. Leave gameplay alone: threats and paths must read as well as before, and
motion blur needs an off switch. For `three.js` web scenes, watch current API shifts:
use `THREE.Timer` instead of deprecated `THREE.Clock`, `PCFShadowMap` instead of
deprecated `PCFSoftShadowMap`, and call `await renderer.init()` before the first render
on WebGPU.

Watch for the effect that takes over. Asked for reflections, a model will flood the street.
Give each effect a cause in the scene and an amount.

## Air

- Fog separates near from far and carries the light's color. Thicken it low and in the
  distance, and take its color from the sky behind it.
- Shafts of light need something to block them and something in the air to catch them.
- A sky matches the sun's direction, the ambient light, and the reflections. Clouds move. Their
  shadows crossing the ground give a large outdoor scene life at a low cost.

## Trees and plants

- What fails: repeated silhouettes, one green, flat cards seen edge-on, leaves with no light
  coming through them, and trunks that enter the ground like poles.
- Vary age, lean, and health. Group plants by water, light, and soil, with bare ground
  between. Add roots, litter, and small growth where they meet the ground.
- Wind goes from trunk to branch to leaf, each faster than the last, with gusts that cross
  the field. Neighbors do not move in step.
- Watch distant foliage for shimmer and for thinning as it shrinks; keep its mass and color.

### Where to get trees and foliage (and when to generate)

See [tools](../../../shared/tools.md) for current libraries (`Poly Haven`, `Fab`
`Megascans`, `Quaternius`, `Kenney`) and procedural tree generators (`ez-tree`, Blender
Geometry Nodes, `SpeedTree`). Match asset choice to target platform: high-res scans for
hero PC/console shots (decimate or add LODs for instancing), lightweight CC0 packs for
mobile/web, and Space Colonization or Weber-Penn growth for custom silhouettes.

### Cutting-edge real-time foliage rendering and wind

- **Opaque micro-geometry and `voxel` `LOD`s vs. tight leaf cards:** where virtualized
  geometry is supported (such as Unreal `Nanite` Foliage with instanced branch
  `Assemblies` and distant `Nanite` `voxels`), favor opaque modeled leaves/needles to
  eliminate alpha overdraw. On web, mobile, and card-based engines, trim leaf cards
  tightly around twig clusters (never large sparse quads) and pack them into a shared
  atlas.
- **Spherical / bent vertex normals + subsurface translucency:** bend card vertex
  normals outward from each cluster center (or a proxy sphere) for fluffy volumetric
  shading without dark plane seams, and add two-sided thin-leaf subsurface translucency
  so sunlit canopies glow from behind.
- **Coverage-preserving `mipmaps` and `A2C`:** standard box-filtered `mipmaps` thin and
  vanish distant leaves; build alpha-coverage-preserving `mipmaps` (or mip-scaled alpha
  cutoff) and use alpha-to-coverage (`A2C`) or temporal dithering so silhouettes hold
  mass without shimmer.
- **Hierarchical GPU wind (zero bone cost) and ray-traced cages:** bake trunk sway,
  branch lag, and leaf flutter weights into vertex colors or pivot textures
  (`Pivot Painter` style) driven by a world-space gust field so neighbors never sway in
  lockstep. For ray-traced forests, deform a coarse proxy/tetrahedral cage around static
  high-res meshes so the GPU avoids rebuilding dense `BVH` structures every frame.
- **Distance scaling (`LOD`s → Octahedral Impostors):** pair `3–4` geometric `LOD`
  tiers with **octahedral impostor** billboards for distant forest bands (multi-angle
  parallax plus baked normal/depth maps), GPU instancing, and frustum/`Hi-Z` culling.

### Grass and ground cover

Grass that looks like plastic spikes usually has a shading or motion fault, not a mesh fault.

- **Root color comes from the ground.** Sample the terrain color at the blade's world
  position, blend to the tip color up the blade, and match the terrain normal at the root.
- **Root depth is free.** Darken by blade height with a cool tint, not with black. Let
  blades receive shadows, and stop small blades from casting them.
- **Wind is one field.** Scroll one world-space noise along the wind direction and weight
  it by height squared so roots stay still. A plain `sin(time)` rocks the field like a
  metronome. Brighten tips slightly on a gust so that the wave reads.
- **Feet part it.** Push blades away from the character and lower them as they bend, or
  they stretch like rubber. For many walkers, draw the bends into a small fading texture.
- **Fade by height, not by a cut.** Shrink blades into the ground over a distance band, and
  let terrain color and detail carry the field beyond it.
- **Translucency follows thickness:** strong at leaf tips, none on trunks. In stylized
  worlds, a few large leaf clusters read better than many small leaves.
- **A few motes, same wind.** Some tens of petals or pollen specks are enough; hundreds
  look like snow and hide threats. Fade them out near the camera.

## Water

- What fails: one wave size, one color at every depth, a hard line at the shore, and
  reflections that show something else.
- Mix several wave scales and directions (for example, summed Gerstner waves for open
  water), suited to the wind and the size of the water. A pond does not have ocean waves.
- It clears and brightens in the shallows. It mirrors at a low angle and lets you see in
  from above. Broken, stretched reflections look more real than perfect ones.
- The edge sells it: wet stone, foam where it hits, a waterline, and ripples around what
  stands in it. Floating things move with it.
- **Planar reflections and signed-slope ripples.** Mirror camera eye, target, and up
  across the water plane, clip geometry below the plane, and hide water receivers to
  prevent feedback. Store foot or impact ripples in a bounded queue and sum **signed
  wave slopes** before normalizing into `(-slopeX, 1, -slopeZ)` so opposing ripples
  cancel naturally; suppress sub-pixel shimmer with screen derivatives and fade
  distortion near shorelines.

## Fire, smoke, and particles

Give each effect a start, a peak, and an end, with a light that belongs to it. Mix a few
large shapes with many small ones, let them take the scene's light and wind, and fade them
where they meet surfaces. Overlapping transparent sprites are costly at native
resolution, so shape them tightly.
