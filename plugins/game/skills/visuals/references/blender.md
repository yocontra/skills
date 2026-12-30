# Blender for agents

Blender runs from Python, so an agent can build, measure, render, and export without
touching the window. Open only the branch you need:

- [Working in Blender](blender-scripting.md): live or headless, sizes first, code checks, review renders.
- [Making the asset](blender-modeling.md): blockout, bevels, topology, UVs, generated variety, sculpt to game mesh.
- [Getting it into the game](blender-export.md): bake, LODs, collision, format, axes and scale, UV flips, engine proof.
- Craft guides: [places and props](world.md), [materials](materials.md), [characters](characters.md), [set pieces](set-pieces.md), [photorealism](photorealism.md).

> **Photorealism warning:** never hand-code realistic hero props, weapons, or furniture
> from `bpy` math primitives. Source scanned/sculpted meshes first and reserve `bpy` for
> part assembly, re-topology, UVs, light map baking, LODs, and collision proxies (see
> [photorealism](photorealism.md)).
