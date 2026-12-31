# The bar

These are the fixed quality outcomes that hold across engines. How you meet them — and
everything else in this plugin — is guidance and starting defaults to adapt as games,
tools, and AI capabilities evolve.

## Native resolution

Draw the scene and the UI at the physical pixels of the display the player is using: the
phone panel, the browser window, the 4K television. Resolution is not a performance
control, so never lower it to gain frame rate and never suggest it.

- Lower resolution has many names: a clamped device pixel ratio, render scale or screen
  percentage below 100, dynamic resolution, checkerboarding, coarse or foveated shading, a
  smaller canvas or letterbox, an upscaler fed by a smaller image. They all count.
- Temporal antialiasing at full input resolution is fine: `DLAA`, `FSR` Native AA, `TSR` at 100.
- Enable active antialiasing on non-pixel-art 3D scenes (`4× MSAA`, native-resolution `TAA`/`DLAA`/`FSR Native AA`, or `FXAA`/`SMAA` fallback) so roof lines, fences, columns, and thin geometry do not stair-step or shimmer.
- Only bloom, blur, ambient occlusion, and volumetric fog may use smaller buffers, and only
  with no visible halo or blockiness. Everything else is drawn in full. Say which ones do.
- A game that already renders below native has a defect. Restore native first, then win the
  time back with real optimization.
- A PC settings menu may give players an upscaler. It is off by default, and the budget is
  met without it.
- Deliberate pixel art is a style and not a saving.

If the user overrides this rule themselves, name the cost once and follow their choice.

`bun run ${CLAUDE_PLUGIN_ROOT}/scripts/native_res_lint.ts <project>` finds the usual
offenders. It reads text only, so also compare the real render target with the display's
pixels in the running game.

## Smooth frames

Hold the target frame rate on the target hardware through the worst moment of play, not
on average. With no stated target, use at least 60 fps, aim for the display's refresh rate,
and say which one you chose. Even pacing matters as much as the rate: one long frame is
visible in a good average. Generated frames do not count.

Measure every visual upgrade against this budget before it stays. When something looks
better and costs too much, find a cheaper way to the same look.

## Size on mobile

A phone or tablet game is at most 800 MB, and smaller is better. This is a hard limit,
because larger games lose installs. Count the installed app plus everything it downloads
before the player has the full game, so moving data to a first-run download does not help.
Ways to get there are in
[phones, tablets, and foldables](../skills/visuals/references/mobile.md).

## Touch and foldables

On phones, make everything bigger than it is on a desktop. Touch targets are at least 44x44 pt
on iOS and 48x48 dp on Android. The game works in every iPhone Duo hinge state. A virtual
joystick is the last resort, with two or three buttons at most. The same page and
[gameplay](../skills/gameplay/SKILL.md) say how.

## Evidence

- Judge the running game, or a frame from it, at full size. Code that should look right
  is not evidence.
- Compare like with like: same camera, light, exposure, and resolution, one change.
- Separate what you measured, what you saw, and what you assume. Never state a frame
  rate, a triangle count, or a test that you did not get from a run.
- Keep the original until the new version is proven. Work on a copy of any `.blend`,
  scene, or asset file that is not in version control.
- Keep debug controls, test toggles, and placeholder web-page chrome off live player HUD
  captures.
