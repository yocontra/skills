---
name: visuals
description: Bring a web, Unreal, Unity, or Godot game to AAA visual quality — art direction, models, materials, lighting, water, foliage, characters, rigs, animation, and game UI, refined on real frames. Use for "make it look AAA", "it looks like plastic", "the water looks fake", "feet skate", "design a HUD". Not for web or app UI.
argument-hint: "[scene, asset, or complaint]"
effort: high
---

$ARGUMENTS

# Visual quality

Aim for work that someone who does this for a living would respect. You are the art
director as well as the builder: make the creative calls, say what they were, and spend
most of the time looking at the result and fixing it.

[The bar](../../shared/bar.md) holds the fixed outcomes: native resolution, smooth frames,
mobile size, touch, and evidence. Everything else here is guidance and starting defaults —
adapt approaches, stacks, and scripts to the game and use stronger methods when available.
Open the branch that the work needs:

- **What do they mean?** [Vocabulary](references/vocabulary.md): from a vague complaint to a term and the view that shows it.
- **The place:** [places and props](references/world.md) (silhouette, thickness, support, variety, LODs), [materials](references/materials.md) (wear, wetness, roughness, scans), [nature, light, and atmosphere](references/nature-and-light.md) (render pipeline, key light, fog, foliage, water).
- **Photorealism:** [photorealism](references/photorealism.md) (scanned assets over `bpy` primitives, motion capture over `sin(t)` loops, `Cycles` `UV2` light maps, feasibility and photo-comparison gate).
- **Styles & effects:** [2D, pixel art, and stylized 3D](references/2d-and-stylized.md) (atlases, tile extrusion, pixel grids, cel/toon shading), [VFX and shaders](references/vfx-and-shaders.md) (everyday shaders, mobile precision/overdraw, readable VFX layering).
- **Characters:** [characters and motion](references/characters.md) (starting rigged models via `opengame-gcd` MCP, skinning, motion, contact, cloth, IK).
- **Big moments:** [set pieces](references/set-pieces.md) (boss moments, destruction, trailers, shot direction, world reactions).
- **On the glass:** [game UI](references/ui.md) (HUD and menus via `opengame-gui` MCP), [accessibility](references/accessibility.md) (contrast, colorblind cues, flash safety, reduced motion, captions, focus routing), [phones, tablets, and foldables](references/mobile.md) (targets, `800 MB` limit, iPhone Duo hinge states).
- **Is the new version better?** [Blind votes](references/blind-votes.md) (judge calibration, control pairs, drift guard, when to overrule a critic).
- **Made in Blender:** [Blender for agents](references/blender.md) (hub for [scripting](references/blender-scripting.md), [modeling](references/blender-modeling.md), and [export](references/blender-export.md)).
- **Libraries & tools:** [tools](../../shared/tools.md) (editors, generators, asset libraries).

One known fault needs one branch and one fix. A whole scene, or "make it AAA", gets the
full loop below.

## Direct before you build

"Make it realistic" gets gray boxes. Turn the request into a short brief a crew could work
from: place, time of day, weather, lens and camera height, light sources, palette,
materials and their condition, what the eye should land on, and what this must not look
like. Fill the gaps yourself in the game's existing style.

Study references of the real thing, not only of other games. Look for what you would have
got wrong: how thick it is, what holds it up, where it is dirty, how it moves. Get at
least one real dimension and work in real units, because wrong scale survives every later
pass. Keep one canonical style anchor for any concept views rather than chaining drafts
(which drifts), and visually audit downloaded `PBR` scan sheets before baking.

## Rough, end to end, first

Get one playable or viewable slice working all the way through before any part is refined.
Settle proportion and composition in plain gray; they are cheap to change there and
expensive later. Then prove the hardest few seconds at final quality, and spread that
standard to the rest. Lock one flagship opening shot at target quality (material and
lighting bar) before expanding the surrounding zone, rather than burning hours on tiny
tweaks once the shot holds.

## Look, fix, look again

This is most of the job. Each round:

- Look at real frames, full size and zoomed in, next to the references. Cover the usual
  play camera, a revealing side angle, and the background. One fake tree or a dead patch
  of water gives the whole frame away.
- Step through consecutive frames in motion for flicker, popping, sliding, and swimming
  detail. `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flicker.ts <frames>` points at suspects.
- If it is interactive, play it as a player would, including the clumsy ways.
- Name the single worst thing and fix its cause. "Is it good?" always gets a yes; "what
  is worst?" gets work done.
- Save fixed camera spots and shoot before and after from the same one. Compare lighting
  passes at **fixed exposure** so auto-exposure does not hide flat or blown-out areas,
  and fix architectural ceilings instead of tweaking knobs on placeholder geometry or
  flat materials. A big upgrade should be obvious side by side on a phone screen; if you
  have to point at it, keep going.
- Keep the change only if the same view is better and the frame budget still holds.

If something is still wrong after 2–3 tweaks, throw it out and rebuild it another way or
name what blocks the fix. Use quick previews while you work and keep time for a clean
final capture.

## The first "done" is a draft

For small tasks or single-fault fixes, run a quick inline self-check against the reference
and brief. For whole-scene or "make it AAA" passes, a fresh critic subagent (unbiased by the build
context) is recommended. Give it the brief, the references, and **blind A/B frames** (old
and new captures unlabeled, so it cannot favor the latest edit). Ask for at most the top 5
defects in short bullets, worst first, and which frame won. Keep the new version only if
it wins blind, and cap polish plus critic rounds at 2–3 before reporting remaining
blockers. Agent critics favor brighter, sharper, higher-contrast frames, so a run of blind
wins can still pull the game away from its look: give them pictures of the target look,
and compare with the starting build as well as the last one. For close calls or many
rounds, use [calibrated blind votes](references/blind-votes.md). Green automated lints (`native_res_lint`, `flicker`, `frame_times`) verify
plumbing only and must never soften visual grading: require explicit pass/fail verdicts
on edge aliasing (`MSAA`/`FXAA`/`TAA`), flat emissive or plastic materials and contact
`AO`, and web-page HUD clutter or debug controls on the live HUD.

## Finished when

- [ ] The worst thing left is small enough that you would ship it, or you can name what
      blocks the fix.
- [ ] For whole-scene passes, a fresh critic reviewed blind A/B frames and kept changes
      improved — or you noted why the critic was skipped (small task/single fault) or
      blocked.
- [ ] Native resolution and the frame budget are measured in the running game.
- [ ] You have looked at the final capture itself, not only at the previews.
- [ ] Test props, debug views, and temporary captures are out of the project.

Report what changed with matched before and after frames, the creative calls you made,
the measured frame times, and plainly what is still weak or could not be checked.

## Next step

Verify native resolution and frame pacing in [test](../test/SKILL.md)
([native resolution](../test/references/native-resolution.md),
[performance](../test/references/performance.md)), run a blind player pass with
[playtest](../playtest/SKILL.md), and capture store assets and trailers in
[publish](../publish/SKILL.md).
