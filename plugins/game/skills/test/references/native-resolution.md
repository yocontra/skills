# Native resolution by engine

Names change between versions, so confirm against the running build: the render target
should equal the physical pixels of the window. A menu, a saved user setting, a device
profile, or a quality preset can override a correct project file. Scan source and config
files early with:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/native_res_lint.ts <project_dir> --json
```

The lint is text-only — also confirm the live backing-store size against display pixels
in the running build.

## Web

- The drawing buffer is CSS size times `devicePixelRatio`. Observe `device-pixel-content-box`
  with a `ResizeObserver` where it exists, because rounding breaks at fractional ratios,
  and follow changes when the window moves to another display or the user zooms.
- `Math.min(devicePixelRatio, 2)` is common advice and breaks the rule on most phones.
- three.js renders at 1x until you call `setPixelRatio`. React Three Fiber's `dpr` defaults
  to `[1, 2]`. drei's `AdaptiveDpr` and `PerformanceMonitor` recipes lower it on purpose.
- Babylon: `setHardwareScalingLevel(1 / devicePixelRatio)`. PixiJS: `resolution` plus
  `autoDensity`. PlayCanvas: `graphicsDevice.maxPixelRatio`.
- Unity's web template can pin `config.devicePixelRatio`.
- Render targets and effect composers have their own size. Check those too.

## Unreal

- `r.ScreenPercentage` at 100 and `r.SecondaryScreenPercentage.GameViewport` at 100. Check
  `r.ScreenPercentage.Default` and its per-platform modes, which can choose a lower value by
  display size.
- `sg.ResolutionQuality` in the saved `GameUserSettings.ini` is a screen percentage. Setting
  a scalability preset can lower it.
- `r.DynamicRes.OperationMode` at 0.
- TSR, DLSS, and FSR upscale only when the screen percentage is below 100. At 100, or in
  DLAA or Native AA mode, they are antialiasing.
- Allow High DPI in Game Mode is on. On mobile, `r.MobileContentScaleFactor` at 0 means
  native; engine device profiles set other values for many phones, so override them.
- The editor viewport scales by the desktop's DPI, so judge a standalone or packaged build.

## Unity

- URP asset: Render Scale 1. The upscaling filters act below 1; FSR also sharpens at 1.
- HDRP asset and cameras: dynamic resolution off. Look for `ScalableBufferManager` and
  `allowDynamicResolution` in code.
- Player settings: Resolution Scaling Mode disabled. `resolutionScalingFixedDPIFactor` 1 in
  every quality level. Mac Retina Support on.
- `Screen.SetResolution` with anything below the display's size.
- The Game view has its own scale and low-resolution toggle. Judge a build.

## Native iOS, Android, TV, and consoles

- Apple: the Metal layer's drawable size should equal view size times the screen's
  `nativeScale`. MetalFX is an upscaler.
- Android: look for `setFixedSize` on the surface, and a game mode or vendor setting that
  scales the app down.
- TV: many boxes report a 1080p app surface on a 4K panel. Ask for the panel's mode and
  check what the surface is.
- Consoles: match the output mode of each model, and treat each model as its own budget.

## Godot

- `rendering/scaling_3d/scale` at 1.0 and `window/dpi/allow_hidpi` on. A `viewport` stretch
  mode renders at the base size, which is right only for deliberate pixel art.

## Pixel art

Draw a small internal canvas at its design size, scale it
by a whole number to the native output, and keep text and effects at native. Mark the line
with `native-res-ok: pixel art` so that the lint accepts it.
