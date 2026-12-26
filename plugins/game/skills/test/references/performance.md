# Performance

Make the same picture cost less. Smoothness that comes from fewer pixels is not
optimization, and the player sees it.

[The bar](../../../shared/bar.md) sets the two hard rules: native resolution and even frame
pacing. [Native resolution by engine](native-resolution.md) lists the settings
that break the first one, several of them without telling you.

## Measure first

- Use a build and hardware like the player's, at native resolution, in the worst scene. An
  editor viewport, a debug build, or a software renderer gives numbers about something
  else; for a browser, confirm the GPU name.
- Capture frame intervals over real play, then judge them:
  `node ${CLAUDE_PLUGIN_ROOT}/scripts/frame_times.mjs <capture> --fps 60`. It reads
  PresentMon, the Unreal CSV profiler, or a plain list of milliseconds such as
  `requestAnimationFrame` deltas.
- With sync on, a frame at the cap hides how much room is left. Use GPU and CPU time per
  frame for that.
- Find which side is the limit before you change anything. A brief resolution
  drop that speeds it up means that pixels are the cost. That is a probe and not a fix; put
  it back.

If you cannot run the game, give the most likely causes in order with the measurement that
would confirm each, and do not claim a gain.

## Spend less, look the same

Take the largest measured cost first. The usual places:

- **Pixels**: overdraw from foliage, particles, and glass; shadow cascades and lights that
  touch too much; many full-screen passes; costly shaders on things that fill the view.
- **Geometry and draws**: no instancing or batching, no LODs, triangles smaller than a
  pixel, objects off screen that still cast shadows.
- **CPU**: work every frame that could run on change, allocation that triggers garbage
  collection, physics and animation for things nobody sees.
- **Hitches**: shader compilation, texture upload, streaming, spawning. Move them behind a
  load or spread them across frames, and warm up what the player will meet. For shaders,
  look at PSO precaching in Unreal, variant stripping and warm-up in Unity, and async
  compile on the web.
- **Memory**: textures larger than they ever appear or uncompressed on the GPU, and
  anything that grows with play time. Heat on a phone is also a budget, so run long enough
  to throttle.

Bake what does not move. Fake what nobody will look at closely. Cut what nobody would
miss, and check that with matched frames.

Re-measure after each change on the same path and revert what did not help. When it still
does not fit, bring the user a choice between specific features, with the cost of each in
milliseconds. Resolution is not on that list.

## Thermal and battery profiling

Heat is sustained CPU, GPU, radio, or NPU load, not memory. Profile on real hardware:

- Cool the device to `nominal` before each 5-minute test scene, fix brightness (for example,
  50%), and unplug the charger (charging phones warm on their own).
- Compare active scenes (idle main screen, worst gameplay, menus) against a 5-minute
  background idle run to catch loops, timers, or GPS that keep running off-screen.
- On iOS, separate CPU, GPU, WebView/WebContent, and radio in Xcode Instruments (Energy
  Log, Time Profiler, Metal System Trace, Core Animation FPS), and verify zero frames per
  second are submitted while the screen is static.

Report before and after percentiles and hitches, hardware, resolution as rendered, what
each change saved, and any visible difference.
