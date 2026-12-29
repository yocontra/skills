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

## 60 FPS AAA look on iGPU and web

You do not need heavy real-time path tracing for grounded surfaces (see
[@maxt3chno](https://x.com/maxt3chno/status/2137917203424911518)):

- **Escape toy-like default shaders:** author PBR materials with intentional roughness
  variation, micro-scratches, edge wear, and dirt buildup in crevices.
- **Bake AO instead of melting integrated GPUs:** bake ambient occlusion directly into geometry or
  light maps, then pair it with HDR environment lighting and cheap contact shadows.

## Where to get them

- **[Poly Haven](https://polyhaven.com) (first stop for `4K`/`8K` `CC0` `PBR`):**
  `100%` `CC0` scanned `PBR` texture sets up to `4K` and `8K` (complete `albedo`,
  `normal`, `roughness`, `AO`, and `displacement` maps, plus `HDRI` skies). No login or
  attribution required; pull directly via `https://api.polyhaven.com` or
  `mcp-for-blender` (`search_polyhaven_assets` / `download_polyhaven_asset`).
- **[ambientCG](https://ambientcg.com):** companion `CC0` library with `1K–8K` `PBR`
  material sets (bark, moss, terrain, stone).
- **Ship-budget discipline:** author and inspect hero close-ups at `4K`, then downscale
  and GPU-compress (`1K–2K`, `KTX2` / `BC7` / `ASTC`) for mobile and web builds so
  texture memory stays on budget.

Scans are the quickest route to real, but look for a light direction baked in and match
their color to your set. Generated and grown materials give endless variation in little
memory. For those, model how the surface forms, such as growth, settling, cracking, and
rot, instead of painting how it looks. Then put the result beside a scan under the same low
light and compare the lit view before the maps. They often hold up at a distance and fail
at arm's length, so check there. Bake the result to ordinary textures unless something
must change live.

Judge under a moving light and at a grazing angle. A material that looks right from only
one side is a picture of a material.
