# 2D art, pixel art, tilemaps, and stylized 3D

Not every game wants PBR realism or Blender-baked normal maps. These patterns cover 2D
production, pixel-art discipline, and non-photorealistic stylized 3D — treat them as
guidance to adapt to your game's art direction and engine.

For PBR material realism, see [materials](materials.md). For native pixel and integer
scaling rules, see [native resolution](../../test/references/native-resolution.md).

## 1. 2D visual hierarchy and production hygiene

- **Figure-ground separation by value and saturation.** Push playable foreground actors
  and interactive props into high contrast and higher saturation; pull background layers
  toward muted contrast, softer edges, and atmospheric tint so silhouettes read on a
  small screen in motion.
- **Comfortable parallax depth.** Scroll background planes slower than the play plane
  (`0.1×–0.7×`) and keep foreground occlusion layers sparse and brief so scrolling never
  induces eye strain or hides hazards.
- **Sprite-atlas packing and tile-edge extrusion.** Pack related sprites into shared
  atlases to cut draw calls. Extrude tile edges by `1–2 px` (repeating border pixels)
  and keep transparent padding between atlas regions so bilinear filtering and mipmaps do
  not bleed neighboring colors as faint seams.
- **Autotiling and 9-slice UI.** Use bitmask/terrain autotiling rules for corners, edges,
  and transitions so levels stay fast to build and free of manual edge mistakes. Use
  9-slice scaling for panels, buttons, and speech boxes so borders keep crisp corners at
  any width or localized text length.
- **Deterministic depth sorting.** Sort top-down/isometric characters and props by a
  consistent ground-contact pivot (`foot_y` or isometric diamond depth), not sprite
  center, so characters walk cleanly behind and in front of pillars and doorways.
- **2D lighting and skeletal rigs.** Normal-mapped 2D sprites give strong depth under
  moving torches or flashes when painted with soft bevel normals. On 2D skeletal rigs
  (Spine, DragonBones, `rigby2d`), verify z-order slots across extreme rotations so arms
  do not pop behind torsos mid-swing.

## 2. Pixel-art discipline

- **One consistent texel grid.** Avoid mixing mismatched pixel scales ("mixels") or
  rotating/non-uniformly scaling pixel sprites awkwardly in world space. Keep UI fonts
  and HUD icons on the same grid (or clearly separated high-res vector UI when that is
  the deliberate aesthetic).
- **Camera snapping vs sub-pixel jitter.** Render the pixel canvas at its low native art
  resolution and scale cleanly to the display with integer scaling (`nearest` neighbor)
  when feasible. Snap camera offsets to whole art pixels to prevent shimmering lines.
- **Hue-shifted palettes.** Shift shadows slightly cooler (toward blue/purple) and
  highlights slightly warmer (toward yellow/cream) rather than darkening or lightening
  purely with black and white.
- **Smear frames and anticipation.** Short `1–2` frame motion smears and strong
  key-pose silhouettes carry far more punch in pixel art than extra in-between frames.

## 3. Stylized 3D (non-photorealistic rendering)

Counterbalance PBR-heavy defaults ([materials](materials.md)) when aiming for illustrated,
cel-shaded, painterly, or toy-like 3D:

- **Value-grouped gradients over noisy micro-detail.** Paint broad top-to-bottom color
  and ambient gradients so silhouettes stay clean at phone size; skip gritty realistic
  roughness noise and tiny specular speckles that sparkle into aliasing.
- **Calm broad areas, detail at focal points.** A harsh, "crunchy" frame comes from noisy
  scans, strong normal maps, sharpening, sparkling highlights, and hard-edged wear masks.
  Calm ground, rock, and floors, and keep grain and worn edges on built props. One global
  filter flattens both, and blur or waxy skin is the opposite failure. Keep neighboring
  materials close in value.
- **Stepped toon / cel shading ramps.** Quantize diffuse lighting with a narrow ramp
  texture and warm/cool shadow tint rather than hard gray-black drop-offs.
- **Silhouette-first outlines.** Use inverted-hull outlines (smoothed vertex normals so
  sharp boxes do not split) or edge-detection outlines weighted by camera distance so
  foreground characters pop without turning distant props into black noise.
- **Selective specular and rim lighting.** Crisp stylized rim lights keep dark characters
  readable against moody backdrops far better than boosting ambient fill globally.
- **Stop-motion and tactile clay aesthetics.** Stepped `12 fps` pose holds, subtle
  fingerprint surface variation, and soft `SDF`-blended shapes create a handmade look
  without heavy texture budgets. For `three.js` stop-motion clay games or title loops,
  see [`claymation`](https://github.com/fournarin/claymation) (MIT).
