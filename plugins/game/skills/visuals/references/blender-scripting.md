# Working in Blender

## Live or with no window

- **Live**, through an MCP server: best for learning a scene, fixing one that exists, and
  small models. Work on a saved copy and take viewport screenshots.
- **No window**, with `blender -b --factory-startup --python-exit-code 1 -P build.py`
  or the `bpy` package: best for long builds, many variants, and assets that belong to a
  game. Without `--python-exit-code 1`, a crashed script exits `0` and looks like success.
  For headless Cycles, configure the GPU device explicitly so it does not silently render
  on CPU. The model is text, so you can rebuild it, compare versions, and change one
  number.

Say which Blender version you target. Operator and node names change between releases, so
look at the installed version when a call fails instead of guessing. In Blender 5.2+,
check these shifts instead of pasting 4.x snippets:

- Slotted action channelbags with `animation_data.action_slot` replace removed
  `action.fcurves.new`.
- `BLENDER_EEVEE` replaces `BLENDER_EEVEE_NEXT`.
- Principled BSDF sockets use `Emission Color` and `Specular IOR Level`.
- `scene.compositing_node_group` replaces `scene.node_tree`.

## Sizes before geometry

Get one real dimension. Then write a parts file with a name, size, position, and the part
that each one rests on. Build from that file and keep numbers out of the code. A change of
size becomes one edit, and a check can ask whether each part touches what holds it.

## Write scripts that hold up

- Start from an empty scene and set the units, so that a run gives the same result twice.
- Prefer `bpy.data` and `bmesh` to operators. Operators depend on what is selected and
  active, and that fails with no window.
- `matrix_world` is stale after you move something. Call `view_layer.update()` first.
- `obj.data` is the mesh before its modifiers. Measure and count the evaluated object from
  the dependency graph.
- Use a fixed seed for all variation. Name everything. Reuse mesh data for repeated parts.
- Never park hidden objects at the world origin with motion blur enabled, or they streak
  across the frame when revealed.
- Save a new file for each version and never write over the user's own.

## Check in code, then look

Render hides gaps, so measure: `BVHTree.overlap` tells you whether two parts touch, and
`find_nearest` how far apart they are. Also count triangles, and look for flipped normals,
loose geometry, and scale that was never applied.

Then render and open the picture after every stage: front, side, three-quarter, and one
close view, in plain gray first. Keep the camera and light the same between versions. Use
the fast engine at low samples for these; save the slow engine for the last image.

Work in stages: blockout, bevels, detail, material, light. Do not decorate a blockout that
has the wrong proportions.
