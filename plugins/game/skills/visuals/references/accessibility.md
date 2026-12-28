# Accessibility and platform compliance

Good accessibility makes every game easier to read, play, and finish — for players with
disabilities and for everyone playing on a bright bus, muted on a couch, or with one
thumb. Photosensitivity limits (`<= 3 Hz`) and accurate store labels are safety and
platform constraints; the remaining practices below are strong design guidance to adapt
to your game's genre and UI.

For HUD layout and reference screens, see [Game UI](ui.md). For touch target minimums
and foldables, see [phones, tablets, and foldables](mobile.md).

## 1. Visual readability

- **Avoid relying on color alone.** Pair semantic colors (friend/foe, rarity, locked,
  danger, puzzle token) with a distinct shape, icon, pattern, or motion cue so colorblind
  players read the scene instantly.
- **Contrast targets (WCAG / Xbox Accessibility Guidelines):**
  - Body text & labels: aim for at least **`4.5:1`** contrast against their backing.
  - Large display text (`>= 18 pt` bold / `>= 24 pt`) and essential UI controls: aim for
    at least **`3:1`**.
  - Put subtle dark plates, outlines, or shadows under floating HUD text over moving 3D
    worlds.
- **Dynamic text scaling.** Support a large-text option (and OS font scaling where
  feasible) without clipping text or shrinking touch targets below `44×44 pt` (iOS) or
  `48×48 dp` (Android).

## 2. Motion and photosensitivity safety

- **Honor reduced motion.** Read the OS setting (`prefers-reduced-motion` on web,
  `AccessibilityInfo.isReduceMotionEnabled()` on iOS/Android with a live change
  listener) and provide an in-game toggle to tone down camera shake, parallax,
  hit-flash bursts, and intense transition sweeps.
- **Flash safety (`<= 3 Hz`).** Keep full-screen or high-luminance flashes at or below
  three flashes per second. Use `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flicker.ts` on
  captured frame sequences to spot unintended high-frequency luminance reversals.

## 3. Audio, captions, and haptics

- Provide clear, high-contrast **subtitles/captions** for spoken lines (configurable size
  and backing opacity) and **visual indicators** for critical off-screen audio cues.
- **Independent audio, haptic, and motion controls.** Expose separate toggles for
  **Music**, **SFX**, **VO**, **Haptics**, and **Screen Shake** rather than bundling them
  into one mute toggle or making audio/haptics the sole signal for danger or success.

## 4. Motor ergonomics, assist modes, and focus routing

- **Input flexibility:** support full button remapping on PC/console, hold-to-toggle
  options for sustained presses, forgiving input windows / assist mode options where
  genre allows, and one-handed / either-hand ergonomics on mobile.
- **Clean keyboard & gamepad focus (common trap):**
  - Track active input device: draw focus rings for keyboard/gamepad navigation and hide
    stray rings during mouse/touch play.
  - When opening a modal overlay, make the background tree inert and move focus inside
    the modal; on close, restore focus cleanly to the opener (or back to the game world
    canvas). Pause gamepad polling for gameplay while a menu holds focus.
- **Screen-reader labels:** add accessible names, roles, and states to menu buttons,
  sliders, and tabs so VoiceOver, TalkBack, and Narrator can navigate menus cleanly.

## 5. Store declarations

Only declare accessibility labels you have tested on the shipped build:

- **App Store:** Accessibility Nutrition Labels (Dark Interface, Larger Text, Reduced
  Motion, Captions, Sufficient Contrast, Differentiate Without Color).
- **Google Play & Xbox:** match published accessibility tags and XAG checks on the real
  device/console build.
