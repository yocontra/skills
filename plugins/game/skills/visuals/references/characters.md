# Characters and motion

People forgive a plain model that moves well, and never the reverse. Start from intent:
what the character decides, what carries its weight, and how it recovers.

## Find which layer is wrong

Reproduce the exact frame and camera. Then separate the layers, because each one can look
like the others:

- **Model**: wrong in the rest pose, from some angle.
- **Skinning**: bones move well and the surface pinches, thins, or drags a neighbor.
- **Motion**: the bones themselves jump, stall, or slide. Watch them with the mesh hidden.
- **Runtime**: right in the source tool and wrong in the engine. Suspect influence limits,
  compression, retargeting, blend order, or the import scale.

Fix the lowest faulty layer, on a copy. If you change motion and surface together, you
cannot tell which one helped.

## Deformation

- Put pivots inside the real volume. Many bad joints are bad pivots.
- Separate swing from twist and spread the twist along the limb with helper bones.
- Get weight ownership right before you smooth. Blind smoothing and nearest-surface
  transfer both leak across limbs and shells.
- Use correctives for what weights cannot do, driven by the pose. Test the combined poses,
  not only the one you sculpted.
- Judge volume, stretch, and collision separately; a fix for one often costs another.

## Up close

- Skin needs light that softens under the surface, pores in the roughness, and color that
  changes over nose, ears, and lips.
- Eyes are wet, sit in shadow under the lid, and catch a light. Dead eyes are usually a
  missing highlight or a stare that never moves.
- Hair is masses first, then strands at the edge. Cards need sorting that holds in motion.

## Motion

- Contact is a promise. A planted foot or a gripping hand stays on its spot, measured at
  the skin and not at the controller. On a moving support, hold it in that support's space.
- Show anticipation, transfer of load, and settling. Offset the parts so that they do not
  all start and stop together, and avoid perfect symmetry and perfect repeats.
- In the air the center of mass follows a parabola, whatever the hips do.
- Knees snap when a leg nears full extension. Adjust the hips before you smooth the knee,
  and keep the pole direction continuous.
- A one-frame hitch hides at play speed and still feels wrong. Look at frame-to-frame
  rotation, then fix that window only. Do not blur a real impact away.
- Eyes lead, then head, then body.

## In the game

- **Blend trees and layered masks.** Drive locomotion with smooth speed/direction blend
  trees, and isolate upper-body actions (reloading, waving, aiming) with masked layers so
  feet keep moving cleanly.
- **Root motion vs capsule-driven movement.** Capsule-driven velocity feels snappier and
  easier to network-predict; root motion gives heavier grounded momentum (just keep
  collision separation strict and watch latency in multiplayer).
- **Runtime IK and ragdoll blending.** Add lightweight foot placement IK on stairs/slopes,
  look-at IK for NPC eyes/heads, hand IK for weapon grips, and smooth animation-to-ragdoll
  blending on knockouts (clamping angular velocity so limbs do not explode).

The clip is not the result; the character under a player's control is. Check starts, stops,
turns, slopes, stairs, interrupted actions, and blends between clips. Response comes
before realism: if a beautiful wind-up delays the input, shorten it. Re-check the exported
asset in the engine at the hardest poses, and count the cost of bones, influences, morphs,
and cloth with the full cast on screen.

Report the layer at fault, the fix, matched frames from two angles, and what you did not
test.
