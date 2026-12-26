# Phones, tablets, and foldables

## Make everything bigger

A layout that looks right on a desktop monitor is too small in the hand. Start larger than
feels natural, then check on a real phone at arm's length, outdoors, with a thumb.

- **Touch targets.** At least 44x44 pt on iOS and 48x48 dp on Android for anything tapped
  during play, and more for actions made in a hurry. Those are floors, not goals. The hit
  area can be larger than the art. Leave about 12 pt between controls so that a miss hits
  nothing.
- **The world too.** Characters, pickups, enemies, and threats need more screen height than
  on a desktop. Bring the camera closer or show less, rather than shrink the scene.
- **Text.** Body text near 17 pt, nothing below 11 pt, and it follows the system text size.
- **Reach.** Frequent actions sit under the thumbs, rare ones at the top. Fingers hide what is
  under them, so show the result above the touch.
- **Edges.** Keep controls out of the safe areas, the home indicator, and the back gesture.

These are sizes in points. Rendering stays at the panel's native pixels.

## Stay under 800 MB

The limit is hard: every extra megabyte costs installs, and people delete the largest apps
first. Set the budget at the start, measure the store-built package plus everything it
downloads for each release, and list its largest files before you cut anything.

- **Make it from code.** Procedural textures, materials, and skies weigh almost nothing and
  stay sharp at native resolution. Models as code work well for buildings, props, terrain,
  and plants: ship the recipe and a seed, and build the variety on the device. Particles,
  sounds, and music layers can be generated too.
- **Generate once, then cache.** Do it at load or in the background, never during play. The
  cache counts toward the space the game takes, so keep it small and clear what is stale.
- **Reuse before you add.** Trim sheets, tiling materials with decals, tints, shared
  skeletons, and mirrored parts give variety with little data.
- **Compress for the device.** ASTC or KTX2 textures, meshopt or Draco meshes, reduced
  animation curves, and Opus or AAC audio. Real-time cutscenes replace video, which is often
  the largest thing in the build.
- **Ship only what is used.** Remove unused assets, engine modules, debug symbols, and
  duplicates, and let the store split by device and language.

Get size from better methods, not from blurry textures. Keep a scan or a hand-made model
where the player looks closely and code does not hold up.

## iPhone Duo and other foldables

Treat a foldable as a main device and not as an odd phone size. Apple asks that a game be
playable in every pose, so design for each of these from the first layout:

| State | What the player has | What the game does |
|---|---|---|
| Closed | The outer display, wider and shorter than other iPhones | A complete game, in a compact layout |
| Partly open, fold upright (book) | Two halves side by side | Nothing vital on the fold; play on one side, map or inventory on the other |
| Partly open, fold across (tabletop) | An upright half and a flat half | The scene above, touch controls below; hands-free moments work well |
| Fully open, either orientation | A large, nearly square display | Show more world or a second panel, not a stretched phone |
| Moving between them | Displays switch while the game runs | Pause if play was live, keep all state, lay out again, and resume on a clear tap |

- Fill each display by changing the view, not with black bars. Check that a wider view gives
  no unfair advantage in competitive play.
- Keep controls in familiar places when the pose changes. Cancel touches that were down at
  the fold, or a stuck stick will walk the player off a ledge.
- Resize the render target to the new display's native pixels at once. The open display has
  far more pixels, so it sets the performance budget.
- Take layout from size classes and the system's fold regions: `UIView.ReservedRegion` or
  `UIArrangementViewController`, from iOS 27.1. Do not compute layout from the hinge angle.
- The hinge itself is an input. Apple allows it for effects and for controlling a game, through
  `UIHingeInteraction` or `onHingeChange`: open a book, lift a lid, squeeze a bellows. Its
  update rate is not guaranteed and other phones have no hinge, so always offer another way.
- Build with a current SDK, or the open display runs the game in a compatibility mode.
- Android reports `FLAT` and `HALF_OPENED` with a fold orientation through Jetpack
  WindowManager. Large displays may ignore an orientation lock.

Test every state in both orientations, and each move between them in the middle of play. The
simulator can set the hinge; use a real device for reach, grip, and heat.
