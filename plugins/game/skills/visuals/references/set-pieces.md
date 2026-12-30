# Set pieces, boss moments, and trailers

A boss waking up, a storm rolling in, or the first view of the city is what people remember
and share. Direct it like a shot and build it like a level.

## Write the shot first

- **Place and history.** What happened here before the player came? Old battle remains, worn
  steps, and drifted snow make a scene feel older than the game.
- **Who and how big.** Put something of known size next to the giant thing. Scale comes from
  that contrast, from slow heavy motion, and from haze between near and far.
- **Beats.** Write them in order with rough times: calm, a sign, the turn, the impact, and the
  new threat. Each beat changes one thing that the player can see or hear.
- **Camera.** Lens, height, where each subject sits in the frame, and one clear move. A low,
  wide lens makes things loom. Leave the frame still when the subject moves.
- **Change over time.** Light, weather, and color can turn with the story, such as daylight
  going into a storm. Decide the first and last frame, then travel between them.

## Make the world answer

Objects that ignore each other look fake however good each one is.

- What falls settles on every surface that faces up, and stays off what is sheltered.
- Feet leave prints when they land, and not before. Cloth, hair, and loose things feel the
  same wind, with gusts.
- Breaking has a cause, a crack that spreads, pieces with thickness, and debris that stays.
  For physical or `voxel` rigid-body destruction (for example, `Box3D` with custom solvers),
  budget solver cost and active debris counts early so frame rates stay smooth.
- A big event reaches everything: the ground shakes, dust lifts, light flickers, the hero
  braces, and the sound arrives with it.

## In play or rendered

Prefer to run it live in the engine with the player in control, or handing control back fast.
It stays sharp at native resolution, it weighs little, and it matches the game. Let players
skip what they have seen — **make cutscene skips state-idempotent** (explicitly apply
end-state transforms, camera targets, music cues, quest flags, and boss wake triggers on
skip so jumping straight to gameplay does not break a door, soft-lock AI, or leave the
camera detached). The gameplay read comes first: a wall of snow is a fine attack only
if the player can see it coming.

An offline render, for example Blender's Cycles, suits a trailer or key art. Build the scene
from a script so that one change does not mean starting again. Work with low samples, then
finish with high samples and denoising, and look for denoiser smears in motion. Never pass
off a render as gameplay on a store page.

For **code-driven motion and offline renders**, expose a stateless `renderAt(t)` frame
function driven by one `timing.json` shared with audio (so frame `N` rendered alone
equals frame `N` rendered after `N - 1`). Review beats as stills first (plus a
three-lighting comparison on one frame) and steer with concrete numbers instead of
adjectives (spring damping: `~0.3` jelly, `~0.5` mascot, `~0.6` toy, `~0.7` logo, `1.0`
text; main subject `>= 25%` of frame width; automated overlap checks after every edit).
Draft fast at low sub-samples or short slices, then apply sub-frame motion blur (`~16×`
accumulation) on the final pass. For the full three-stage indie trailer pipeline
([`Polden` Workshop](https://workshop.polden.gg/en/)), see
[marketing](../../publish/references/marketing.md#game-trailers-steam-youtube-launch).

## Before anyone sees it

- For trailers and store videos, frame 1 is the hook: lit, moving, and readable muted at
  phone size. Never fade in from black, which produces a black thumbnail.
- Inspect a contact sheet (every beat plus neighbor frames around each cut) before running
  a full render. For seamless loops, check that the pixel jump from last frame to first
  stays within the normal frame-to-frame step (`p90`).
- When encoding captures or trailers with FFmpeg from an agent, pass `-nostdin` (avoids
  hanging for input) and explicit `bt709` color tags (prevents color shifts across
  phones), and verify decoded audio and video durations match within one frame.

Go through the moment frame by frame and look for the usual faults: flat light, plastic
surfaces, repeated shapes, things that float, cloth that passes through the body, feet that
slide, and a cut or pop at each beat. Fix the worst, and go again.
