# Getting it into the game

An asset is finished when it looks right in the engine, not in Blender.

## What does not travel

- **Procedural materials.** Engines read image textures and simple values. Bake color,
  roughness, metal, normal, and occlusion, or rebuild the material in the engine. Rebuilding
  it, or generating textures on the device, also keeps a mobile game small.
- **Modifiers and Geometry Nodes**, unless you apply them. The glTF exporter leaves modifiers
  out by default; turn on Apply Modifiers (`export_apply`). It cannot apply them to a mesh
  with shape keys, so settle those first.
- **Constraints, drivers, and simulation.** Bake motion to bones or shape keys, or simulate
  it in the engine.
- **Lights and the view transform.** Match the look in the engine; do not expect it to match.
- **Screen UVs and measured constants.** GLB screen UVs can place `v = 0` at the top, so
  WebGL `CanvasTexture` screens render upside down unless you set `flipY = false`. Export
  rig-measured spatial constants (grip/seat offsets, surface heights, baked movement
  speeds) into a generated module so runtime code stays in sync with the source rig.

## Prepare

- Apply scale and rotation. Put the origin where the game needs it: feet, hinge, or grip.
- Blender is in meters with Z up. Each engine differs, so let the exporter convert, then
  measure one known size and check which way is forward after import.
- Make LODs that keep the silhouette and drop small parts first. Make collision from a few
  simple convex shapes, not from the visible mesh.
- Name things as the engine expects, because some use names to find collision and LODs.
- One atlas or a few shared materials saves more draw calls than fewer triangles do.

## Format

glTF binary (`GLB` / `glTF 2.0`) suits the web, Godot, and most modern pipelines;
treat it as the runtime contract rather than raw `FBX`, `OBJ`, or uncleaned DCC
exports. For browser 3D delivery, run **`glTF Transform`** (`prune`, deduplicate
materials/textures, simplify, `Meshopt` or `Draco` geometry compression, and
`KTX2`/`BasisU` or `WebP` textures), decide baked vs dynamic lighting before export,
and fix scale/pivot defects upstream instead of patching them in runtime code. `FBX`
is still the safe choice for animated characters in Unreal and Unity; `USD` suits
large scenes shared between tools. Use one format per project where you can.

## Prove it

Automate the export, so that a fix in the source reaches the game by one command. Open the
result in the engine beside a person and the assets around it, in game light, from the play
camera. Check scale, facing, shading seams, normal map direction, the hardest animation
poses, LOD changes, collision, and the file size. Fix faults in the source and export
again, never in the exported copy.
