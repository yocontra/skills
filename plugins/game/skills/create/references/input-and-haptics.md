# Cross-platform input architecture and haptics

Responsive controls make every game feel twice as expensive. Treat these patterns as
starting guidance so keyboard, mouse, controller, touch, and handheld players all get
first-class responsiveness without platform hacks scattered through gameplay code.

For mobile touch schemes, see [gameplay](../../gameplay/SKILL.md) and
[phones and foldables](../../visuals/references/mobile.md). For accessibility remapping
and focus traps, see [accessibility](../../visuals/references/accessibility.md).

## 1. Logical actions, contexts, and disambiguation

- **Bind actions, not physical keys.** Map physical inputs to semantic actions (`jump`,
  `interact`, `fire`, `pause`) inside switchable **input contexts** (`gameplay`,
  `vehicle`, `menu`, `photo_mode`). Enabling a menu context swaps bindings cleanly
  without leaking gameplay actions behind modals.
- **Chord, tap, and hold disambiguation.** When one button serves multiple jobs (for
  example, tap to reload, hold to interact), give explicit hold timers with radial
  progress feedback, and cancel lower-priority taps cleanly once a hold triggers.
- **Scancodes vs keycodes for international keyboards.** Bind directional keys (`WASD`)
  by physical **scancode** (`KeyW`, `KeyA`, `KeyS`, `KeyD`) so AZERTY (`ZQSD`) and
  QWERTZ players keep comfortable hand positions automatically — while showing the
  player's *localized display key label* in HUD prompts.
- **Holds, one-shot presses, and focus-loss hygiene.** Keep `held` and `pressed` sets
  separate so `keyup` clears only `held` and brief taps survive until a simulation tick
  consumes them (never clear gameplay presses on render frames that ran zero ticks).
  Consume one-shot presses atomically (`pressed.delete(action)`), use an ordered command
  queue instead of a set when combo count or order matters, accumulate pointer deltas
  between reads and zero once consumed, and clear all holds, pending presses, and
  pointer motion on window `blur` so controls never stick after focus loss.

## 2. Sticks, mouse, and aim feel

- **Radial deadzones over axial.** Axial deadzones (`abs(x) < d`) create stiff cardinal
  snapping. Apply a **radial deadzone** on stick magnitude, then **rescale** the
  remaining `[deadzone..1]` range smoothly to `[0..1]` so gentle diagonal micro-aim
  works smoothly.
- **Aim curves and subtle magnetism.** Use an exponential or S-curve response on right
  stick look (fine control near center, fast turn at full deflection). On controller
  shooters/action games, consider subtle friction or magnetism near targets (tunable and
  optional in accessibility settings) without overriding player intent.
- **Raw mouse and FOV-scaled sensitivity.** Bypass OS pointer acceleration for camera
  look, expose independent X/Y and ADS sensitivity sliders, and scale look speed smoothly
  with zoom/FOV.

## 3. Device hot-switching, glyphs, and remapping

- **Hot-switch with drift debouncing.** Switch UI prompt glyphs when the active device
  changes (keyboard/mouse ↔ Xbox ↔ DualSense ↔ Switch ↔ Steam Deck), ignoring tiny
  resting stick noise below a higher switch threshold (`~0.25–0.35`) so minor drift
  does not flicker glyphs every frame.
- **Dynamic glyph atlases.** Query the actual controller family for prompts — include
  **Nintendo Switch A/B & X/Y position awareness** (confirm/cancel conventions differ
  from Xbox/PlayStation), PlayStation shapes, Xbox letters, and Steam Deck labels.
- **Rebind conflict and swap UX.** When a player binds a key already assigned elsewhere
  in the same context, swap cleanly or highlight the conflict clearly instead of
  silently wiping the other action. Keep a one-click "Reset to defaults" button and
  guard menu-confirm/cancel so players cannot unbind themselves out of the settings menu.

## 4. Platform haptic APIs

For research-backed `< 20 ms` audio-tactile binding, intensity/sharpness envelopes,
anti-numbness burst limits, and ethical reward rules, see
[audio-haptic feel and reward](../../gameplay/references/audio-haptic-feel-and-reward.md).

Keep haptics behind one semantic table (`ui_tick`, `hit_confirm`, `heavy_impact`,
`charge_swell`, `combo_tick`, `reward_bloom`, `error_thump`) with per-platform backends
and graceful no-op fallback:

| Platform | API / hardware | Practical note |
|---|---|---|
| **iOS** | Core Haptics (`.ahap`) / `UIImpactFeedbackGenerator` | Pre-warm the engine and stop/restart cleanly after background/interruption; skip on devices without Taptic Engine |
| **Android** | `VibrationEffect` (`Composition` / `createPredefined`) | Check actuator capability: linear resonant actuators (LRA) feel crisp, while cheap budget ERM motors buzz loudly — dial back or shorten subtle ticks on ERM hardware |
| **PlayStation (DualSense)** | Adaptive triggers + HD haptics | Treat triggers as an accent (resistance, weapon breaks) with a global intensity toggle so hands do not fatigue |
| **Switch / Xbox / PC** | HD Rumble / impulse triggers / XInput motors | Map high/low motor channels differently (crisp pop vs heavy rumble) rather than blasting both identically |
