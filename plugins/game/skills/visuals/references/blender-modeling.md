# Making the asset

> **Photorealism check:** for realistic hero props, weapons, or organic furniture, start
> from scanned/photogrammetry or sculpted meshes (`Poly Haven`, `Quixel` `Megascans`,
> image-to-3D + re-topology) rather than coding silhouettes from `bpy` primitives — see
> [photorealism](photorealism.md).

- **Blockout.** The big shapes at true size, next to a person-sized box. The silhouette from
  the play camera has to work before you go on.
- **Build it like the real thing.** Separate parts where the real object has separate parts.
  Panels have gaps, lids have hinges, and bolts hold something.
- **Bevels.** Almost nothing has a perfect edge. A small bevel with weighted normals catches
  light and does more for realism than most textures.
- **Topology.** Even quads where it bends, edge loops around joints, eyes, and mouth. On
  hard, still things any clean shading will do. Remove faces that nobody can see.
- **Modifiers.** Keep mirror, array, bevel, and boolean live while you design. Booleans leave
  bad shading, so clean up around the cut.
- **Generated variety.** Geometry Nodes or a script with a seed can make a hundred rocks,
  fences, or shop fronts from a few rules. Vary what differs in life and hold the rest. Look
  at twenty results together, and fix the rule and not the one bad result.
- **Sculpt to game mesh.** Sculpt for form, then make a low mesh that keeps the silhouette, and
  bake the rest into a normal map. If detail does not change the outline, bake it.
- **UVs.** Hide seams in creases and on the back, keep density even between things that stand
  together, and leave padding for mip levels. Overlap mirrored parts to save space. Use
  trim sheets and tiling materials for buildings. Check with a checker texture.

Finish one asset to final quality, all the way into the engine, before you make the set.
