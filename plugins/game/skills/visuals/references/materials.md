# Materials and surfaces

If the shape is wrong in flat gray, fix the shape first. Then make the surface tell its
history.

- **Three scales.** Broad wear and color shift, then seams and tool marks, then grain. Most
  fake surfaces have only the last one. Stop when detail gets close to a pixel at the play
  distance, or it will sparkle.
- **Wear has a cause.** Water sits low, dust sits in shelter, hands and wheels polish, sun
  fades one side, and rust runs down from the bolt. Drive masks from the shape and the
  world, not from random noise.
- **Roughness does the work.** Variation in roughness sells a surface more than color does.
  Metal is metal or it is not. Real base colors sit in a narrow middle range, with no
  shadows or highlights painted in.
- **Wet is a state, not a coat of varnish.** Damp darkens porous stone and smooths it a
  little; standing water hides the grain under it. High points stay dry.
- **Break the tile.** Look from above and from far away. Blend two scales or two materials,
  use decals where something happened, and hide the repeat at the edges.
- **Keep scale true.** Bricks, planks, and weave have known sizes. Hold texel density even
  across things that stand together.
- **Check the plumbing.** Color space, normal direction, channel packing, and compression
  cause many "bad material" reports.

## Where to get them

See [tools](../../../shared/tools.md) for `CC0` scanned `PBR` texture libraries
(`Poly Haven`, `ambientCG`), `Matsynth`, and `Material Maker`. Bake ambient occlusion
and multi-bounce `Cycles` `UV2` light maps for integrated GPUs and web builds (see
[photorealism](photorealism.md)) instead of relying on expensive real-time path tracing
or flat dynamic fills. Author and inspect hero close-ups at high resolution,
then downscale and GPU-compress (`1K–2K`, `KTX2` / `BC7` / `ASTC`) for mobile and web
builds so texture memory stays on budget.

Scans are the quickest route to real, but look for a light direction baked in and match
their color to your set. Generated and grown materials give endless variation in little
memory. For those, model how the surface forms, such as growth, settling, cracking, and
rot, instead of painting how it looks. Then put the result beside a scan under the same low
light and compare the lit view before the maps. They often hold up at a distance and fail
at arm's length, so check there. Bake the result to ordinary textures unless something
must change live.

Judge under a moving light and at a grazing angle. A material that looks right from only
one side is a picture of a material.
