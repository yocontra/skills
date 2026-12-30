# Exact: Android compatibility, OpenGL ES 3.1, and TV

Older and budget Android phones and TV boxes need explicit compatibility settings for
minimum API level, 32-bit ARM splits, TV launcher metadata, and OpenGL ES 3.1 where
Vulkan 1.1 is unavailable. Track upstream progress in
[expo/exact#5478](https://github.com/expo/exact/issues/5478).

## Android `app.json` configuration

- **Minimum SDK (`minSdkVersion`).** Apps with an embedded game world can set
  `host.android.minSdkVersion` in `app.json` to an integer from `30` through `36`
  (default `33`). Android 11 (API 30) and later are supported; Android 10 (API 29) stays
  outside the supported range.
- **Android TV (`host.android.television`).** Supply a `320×180` PNG banner that includes
  the app's name:

  ```json
  {
    "host": {
      "android": {
        "television": { "banner": "assets/tv-banner.png" }
      }
    }
  }
  ```

  Direct APKs then appear on the TV home screen and require no touchscreen. Google Play
  builds refuse this setting until Play TV bundle support lands in `expo/exact#5478`.
- **ARM splits (`ABI`).** `arm64-v8a` is the default. Select both `arm64-v8a` and `armeabi-v7a`
  for direct APKs targeting 32-bit phones or TV boxes. Inspect a connected device with
  `adb shell getprop ro.product.cpu.abilist`.
- **Controllers, text, cold start, and rotation.**
  - Hat-based D-pads work automatically; when a controller sends both hat and key events,
    a direction stays held until both release.
  - Android 11 draws game system text with the system font rather than a small-caps
    fallback; pack a glyph set for connected scripts such as Arabic below Android 12.
  - New windows keep requesting frames until the first frame is drawn, preventing empty
    boards under controls on cold start.
  - Rotation replaces Vulkan buffers using the view's new size so touch input stays
    aligned with the board.

## OpenGL ES 3.1 fallback for non-Vulkan devices

- **Shader baking (`--contract gles`).** Bake `GLSL ES 3.10` shaders with
  `bake_shaders --contract gles <file>`. Exact rewrites read-only storage buffers (poses,
  joints, and materials) into integer texture reads so GPUs with zero vertex storage
  blocks can still run skinned meshes; splits dual-sampler textures across separate units;
  maps loaded depth textures to a second float unit; and supplies mip counts and array
  lengths from a uniform block.
- **Bake constraints.** The `gles` target refuses compute stages, writable storage
  buffers, storage numbers that are not four bytes wide, and stages that exceed the
  guaranteed ES 3.1 texture-unit limit.
- **Runtime fallback and manifest checks.** Check
  [expo/exact#5478](https://github.com/expo/exact/issues/5478) for current runtime GLES
  loader and Play packaging status: the `gles` shader bake target has merged, while the
  Android runtime GLES renderer, Play TV bundles, and 32-bit Play packaging continue
  landing there. On OpenGL ES 3.1 fallback manifests, declare GLES 3.1 (`0x00030001`) as
  `required="true"` and Vulkan (`0x400003`) as `required="false"`, and inspect the merged
  manifest (`bundletool dump manifest` or `apkanalyzer`) to ensure no library adds a
  required `android.hardware.vulkan.*` feature that hides the build on Google Play.

## Mobile resolution, performance, and emulator notes

- **Native resolution.** Keep `1:1` native panel resolution even on lower-end Android
  devices and fallback paths. Cut shadows, bloom, ambient occlusion, or light count
  rather than pixel count.
- **macOS ARM64 emulators (`MoltenVK`).** Verify shader compilation on emulator builds
  and watch for Vulkan emulators that advertise `ASTC` but sample black texture pixels;
  use an `RGBA8` Android development texture catalog when needed.

## Verification checklist

1. Run shader bake checks (`cargo test --manifest-path gpu/Cargo.toml -p exact-gpu-bake -p exact-gpu-manifest --lib gles`
   or the project's shader bake tests).
2. Cold-start test on real Android hardware (including API 30/31, non-Vulkan devices once
   the runtime GLES loader lands on your Exact commit, and TV with a physical controller
   when shipped): check title draw, D-pad/controller input, rotation, Home resume,
   full-display fill, and zero graphics log errors.
3. Inspect each release APK or AAB with `bundletool dump manifest` or `apkanalyzer` to
   confirm selected ARM splits, GLES and Vulkan `<uses-feature>` flags, and TV-only
   Leanback.
4. Measure 30 seconds of real presentation frame times on device: confirm scene raster
   size matches the panel and aim for the `60 fps` default in
   [the bar](../../../shared/bar.md) (rolling 1-second minimum `>= 30 fps` only as an
   explicit legacy API 30 / GLES 3.1 hardware floor override).
