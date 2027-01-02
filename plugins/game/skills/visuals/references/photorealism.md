# Photorealism reality check (assets, animation, lighting, and feasibility)

Agents rarely achieve photorealism by writing more code. They hit a hard ceiling when
they hand-code hero props from `bpy` primitives, synthesize human walk cycles with
`math.sin`, apply scalar roughness to decade-old research avatars, or light interiors
with dynamic fill lamps alone. Use this guide to pick real inputs, prove the lighting
budget early, or pivot cleanly to intentional stylization.

For general asset/material/lighting craft, see [places and props](world.md),
[materials](materials.md), [nature, light, and atmosphere](nature-and-light.md), and
[characters and motion](characters.md). For Blender pipelines, see
[Blender for agents](blender.md).

## Contents

- [1. The 4 photorealism failure modes (and real fixes)](#1-the-4-photorealism-failure-modes-and-real-fixes)
- [2. Feasibility gate by engine and target](#2-feasibility-gate-by-engine-and-target)
- [3. Blind photo-comparison gate](#3-blind-photo-comparison-gate)
- [4. High-investment hill-climb ("Council of Three")](#4-high-investment-hill-climb-council-of-three)

## 1. The 4 photorealism failure modes (and real fixes)

### Hero props and weapons: never hand-code realistic silhouettes from `bpy` primitives

Code-assembled cylinders, boxes, and bevels produce toy-like proportions, dead flat
planes, and missing micro-mechanics under close-up lighting.

- **Source real geometry first:** pull scanned or sculpted meshes from `Poly Haven` 3D
  models, `Fab` / `Quixel` `Megascans`, licensed `Sketchfab` photogrammetry, or
  reference-photo image-to-3D (`Tripo`, `Meshy`, `Hunyuan3D`) followed by Blender
  re-topology and high-to-low normal/AO/roughness baking.
- **Keep `bpy` Python for engineering, not sculpting:** use scripts for part
  assembly, exact real-world scaling, UV packing, `UV2` light map unwraps, LOD chains,
  collision proxies, and QA validation renders.
- **Physically scaled manufactured props and parametric CAD clearance:** source
  industrial and warehouse props from verified datasets such as `NVIDIA SimReady`
  (`3,285` `CC BY 4.0` USD packages — treat downloaded USD files as untrusted data,
  verify license and units, and convert offline to `GLB`). For articulated machinery
  (suspension, pistons, gates, lifts), drive CAD geometry, runtime constants, and
  physics colliders from one versioned dimensional manifest (metres and radians) and
  verify clearance across full travel and steering limits *before* detailing.

### Human animation: never math-keyframe `sin(t)` base locomotion

Analytic sine/spline curves lack weight shift, hip counter-rotation, foot-roll impact,
and micro-imperfections; viewers read them instantly as stiff robots even with good rigs.

- **Start from real motion capture or trained motion models:** pull base locomotion and
  interactions from `opengame-gcd`, `Mixamo`, `CMU`/`AMASS`, `HY-Motion`, `Gait Motion`,
  or video-to-mocap extracted from reference footage.
- **Keep procedural IK thin:** use IK and retargeting strictly for correction layers —
  foot planting on uneven ground, hand-on-desk or weapon-grip anchors, eye/head look-at,
  and knockout ragdoll blending — never as the primary walk, run, or sit loop.

### Characters and faces: avoid legacy scalar-roughness, no-morph avatars

2010-era research packs (such as raw `Rocketbox` avatars with painted-on scalp hair,
single scalar roughness values, and stripped morph targets) look waxy and dead under
modern PBR lighting.

- **Require modern PBR character pipelines:** use `MetaHuman`, `CC4`, scanned
  photogrammetry, or high-res sculpted meshes with baked **roughness + micro-pore
  normal + subsurface-scattering (`SSS`)** maps.
- **Protect face and hair life:** keep real **hair cards or strands** (not dark albedo
  painted on the skull), wet corneal highlights with natural blink/saccade morph targets,
  and cloth-fold normal/roughness maps. Keep morph targets intact on hero characters
  instead of stripping them blindly during export.

### Lighting, bounce GI, and lived-in surfaces

Dynamic `HemisphereLight` + `PointLight` + `SSAO` alone never creates believable
interior bounce light or contact grounding in WebGL or mobile renderers.

- **Bake real bounce GI:** on Three.js/WebGL, Unity, and Godot, bake multi-bounce
  Blender `Cycles` light maps into `UV2` (or use `Lumen`/path tracing on desktop/console
  Unreal) and pair **per-zone HDRI / `PMREM` reflection probes** so metals and glass
  reflect the actual room.
- **Break up flat planes:** large carpets, painted drywall, and tabletops need macro
  color/roughness variation plus micro-normal maps and subtle wear/grime decals — never
  one flat tint or tightly repeating tile.
- **Ground every contact:** add contact shadows under chair casters, desk legs, props,
  and planted shoes so nothing floats off the floor.
- **Layer 3-tier set dressing:**
  1. *Primary architecture & furniture:* structural frames, trim, desks, doors, seating.
  2. *Functional clutter:* cables, power strips, wall outlets, vents, switches, mugs,
     paper trays, badges, signage brackets — the real-life hardware that sells scale.
  3. *Micro wear:* edge scuffs, baseboard dirt, subtle dust, and polish where hands sit.

### Exterior and architectural scenes

- **Recessed reflective glass, not glowing quads:** build recessed window openings with
  frames, mullions, specular sky reflections, and subtle interior depth or parallax —
  never flat emissive yellow rectangles.
- **Real-world scale and lot spacing:** work from real-world dimensions (metres or feet)
  for streets, sidewalks, setbacks, lots, doors, and vehicles so neighborhoods and
  exteriors do not read as cramped toys.
- **Cool sky fill against warm sun:** even at golden hour, preserve crisp cool sky fill
  in shadows so sunlit planes pop cleanly instead of washing the whole frame in dark
  muddy orange.
- **Grounded exterior contact AO and terrain breakup:** add soft contact shadows and
  `AO` under tires, curbs, foundations, fences, and parked props, and break up turf,
  asphalt, and concrete with multi-scale roughness and macro wear rather than uniform
  plastic stripes.

## 2. Feasibility gate by engine and target

Decide honestly *before* building whether photorealism fits the runtime budget and asset
pipeline:

| Engine / target | Photorealism path | Realistic expectation |
|---|---|---|
| **Unreal 5 (PC / console)** | `Lumen` + `Nanite` + `Quixel` `Megascans` + `MetaHuman` + motion capture | Best native path for true photorealism; budget shaders, VRAM, and `800 MB` limit on mobile |
| **Unity / Godot** | Baked light maps + scanned PBR (`2K–4K`) + motion capture + `PMREM`/probes | Strong near-photoreal scenes when light maps and scanned props are baked up front |
| **Three.js / WebGL / Mobile** | `Cycles`-baked `UV2` light maps + scanned/sculpted props + real motion capture + `KTX2`/`WebP` maps | Achievable **only** with all four ingredients; dynamic lights + primitive props always fall into uncanny plastic |

**Honest pivot rule:** if the project cannot ship scanned/sculpted hero assets, real
motion capture, and baked GI (or `Lumen`), pivot early to intentional **stylized, painterly,
cel-shaded, or miniature-diorama** art direction. Cohesive stylization always looks
sharper and ships faster than uncanny half-photorealism.

## 3. Blind photo-comparison gate

Before calling a photorealistic scene or hero prop done, place **full-resolution native
captures** side by side with **3 real photographs** of the same real-world space or
object (same rough focal length and lighting tier):

- Reject primitive box/cylinder silhouettes or toy-like bevels on close-up props.
- Reject uniform scalar roughness, plastic skin, painted-on hair, or flat blank walls.
- Reject missing color bleed, absent contact shadows, or floating furniture/feet.
- Reject stiff/looping mannequin poses or empty sterile rooms missing tier-2 clutter.

Green automated checks (`native_res_lint`, `flicker`, `frame_times`) verify plumbing
only and must never soften visual grading. Require explicit pass/fail verdicts on:

1. **Edge aliasing:** active `MSAA`, `FXAA`, or native `TAA` without stair-stepping or
   shimmer on roof lines, fences, columns, and thin geometry.
2. **Surface fidelity and grounding:** no flat emissive or plastic surfaces, and clear
   contact `AO` under feet, tires, curbs, and foundations.
3. **Live HUD cleanliness:** no web-page HUD clutter or debug controls visible over
   gameplay.

Hand the unlabeled comparison to a fresh critic pass (see
[Look, fix, look again](../SKILL.md#look-fix-look-again)) and fix the top structural
defect before tweaking post-processing knobs.

## 4. High-investment hill-climb ("Council of Three")

For major or overnight polish sprints (keep the single-critic loop for routine tasks):

- **Eliminate "video game" giveaways honestly:** identify what subconsciously tells the
  brain a frame is synthetic (flat roughness, missing contact shadows, sterile empty
  surfaces, robotic motion) and fix the cause. Never hide weak assets or flat lighting
  behind excessive bloom, fog, darkness, motion blur, depth of field, or heavy film
  grain.
- **Run an independent Council of Three on the live build:** spawn 3 specialist critics
  inspecting real screenshots, gameplay recordings, and measured performance numbers
  (no grading on a curve, no sympathy points). Require **blind independent verdicts
  first** — each critic commits its scores and top defects before seeing the other
  critics' outputs:
  1. Graphics engineer, cinematographer, and photorealism specialist.
  2. Physics, animation, gameplay, and immersion specialist.
  3. Creative director, technical director, and performance specialist.
  Keep their taste honest with [blind votes](blind-votes.md).
- **Checkpoint and escape local maxima:** keep a best-known working checkpoint, capture
  identical before/after views, and revert regressions immediately. When incremental
  tweaks stall at a local maximum, **switch the underlying rendering, asset, or
  simulation approach** instead of polishing a weak foundation.
