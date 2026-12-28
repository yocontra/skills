# Memory, VRAM, and mobile package-size engineering

Short 60 fps captures hide memory leaks and package bloat. Audit peak RAM, VRAM, GC
churn, and store-delivered download size on real target hardware before declaring a build
ready.

[The bar](../../../shared/bar.md) sets the hard mobile ceiling: **`800 MB` total**,
including the installed app and everything downloaded before the player has the full game.
For frame pacing and GPU profiling, see [performance](performance.md).

## 1. Mobile RAM ceilings (Jetsam and LMK)

Low-end phones (`3–4 GB` RAM) give a game far less usable memory than total RAM — iOS
Jetsam and Android Low Memory Killer (LMK) terminate processes abruptly once memory
spikes during a scene swap or ad load.

- Budget peak total RAM conservatively on the weakest supported phone (for example,
  `<= 700–1,000 MB` on `3–4 GB` devices; verify your own real ceiling under OS pressure).
- Profile across **15+ minutes of hot play** including `10+` level reloads, store/paywall
  opens, and ad pods — not a 30-second title-screen run.
- Watch both CPU heap and GPU/VRAM allocations; on Web/WebGL/WebGPU, watch texture and
  buffer counts across reloads because detached GPU objects leak outside JS heap totals.

## 2. Asset and runtime memory hygiene

- **GPU-compressed textures:** avoid shipping raw PNG/RGBA bitmaps straight into VRAM
  for large 3D/2D atlases. Prefer `ASTC` (mobile), `BC7` (desktop/console), or
  `KTX2`/Basis (web), with mipmaps for 3D surfaces and atlas packing to cut draw calls.
- **Mesh & animation compression:** quantize/compress meshes (`meshopt`, Draco) and
  re-sample redundant animation keyframes.
- **Stream long audio:** compress and stream music/ambience (`OGG`/`Opus`/`AAC`); keep
  only short SFX decoded in RAM (see [audio](../../gameplay/references/audio.md)).
- **Explicit disposal & pooling:** dispose GPU resources, materials, and audio buffers on
  scene unload; pool bullets, particles, enemies, and floating damage numbers to avoid
  garbage-collection frame hitches during heavy combat.
- **Shader pre-warming:** compile or warm pipelines during loading screens so the first
  combat effect does not hitch gameplay.

## 3. Keeping mobile builds under `800 MB`

- Measure **store-delivered size per device** (plus mandatory first-run downloads), not
  debug archive size.
- Move optional biomes, chapters, or localized voice packs into On-Demand Resources
  (`ODR` on iOS) or Play Asset Delivery (`PAD` on Android) — remember mandatory
  first-run downloads still count toward the `800 MB` bar.
- Strip debug symbols, editor/test assets, unused font weights/subsets, and unneeded
  CPU architectures (`arm64` only on modern mobile stores unless explicitly targeting
  legacy `armeabi-v7a`).
- Use atomic staging (`temp -> rename` + rollback) when packaging web exports so partial
  builds never ship, and verify offline/service-worker manifests match exact content hashes.

## 4. Optional bundle-budget helper

`bundle_budget.ts` is an optional helper for any build output directory, `.ipa`, `.aab`,
or `.zip`:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/bundle_budget.ts ./dist --max-mb 800 --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/bundle_budget.ts ./build/game.aab \
  --downloads-manifest ./first-run-assets.json --max-mb 800 --json
```

It reports total size (plus optional first-run downloads), lists the top 15 largest
files, flags uncompressed `.wav`/`.bmp`/`.tiff`/`.psd` files, and catches stray source
maps or debug artifacts (`dSYM`, `*.map`, `*.pdb`).
