# Systems that hold up

Many games feel bad because a rule is wrong at its edges and not because of tuning. The
numbers here are places to start; measure and change them.

## Contents

- [Movement](#movement)
- [Fights](#fights)
- [Rewards](#rewards)
- [Failure, pause, and saves](#failure-pause-and-saves)
- [Playing together](#playing-together)
- [Hints and warnings](#hints-and-warnings)
- [Teach, test, twist](#teach-test-twist)
- [Core mechanical levers (pick the few that fit)](#core-mechanical-levers-pick-the-few-that-fit)
- [Edge-case craft checks](#edge-case-craft-checks)

## Movement

- Run the rules on a fixed step and draw between steps. Clamp a long frame, so that a
  stall does not throw the player through a wall.
- Design a jump from its height and its time to the top, then work out gravity and launch
  speed. About `0.35 s` up, `0.1 s` of coyote time (clear the timer immediately on jump
  so no double-jump exploit appears), and a slightly longer jump buffer (clear on spend
  **and** on death so players never auto-jump on respawn) suit a quick platformer.
- **Variable jump height and faster falling.** Launch on frame 1; cut upward velocity on
  early release only while still rising (never after the apex). Multiply gravity around
  `1.5×` during descent for snappy landings, then re-test the widest gaps.
- **Camera look-ahead.** Shift the camera gently along sustained movement intent to
  reveal threats earlier. Ignore small stick micro-movements and let the view settle
  before flipping on rapid reversals.
- **Dash resets.** Show dash charge in-world (scarf, glow, or meter), change it
  immediately on spend, and refill only on true ground contact (never wall brushes).
  Place safe reset islands between multi-gap chains.
- Where art looks solid, it is solid. Walk every edge from both sides. Steep slopes slide, and
  step-up must not climb them.
- A rider moves with the platform and is drawn at the same instant. If only the picture
  jitters, fix the drawing and leave the physics alone.
- Follow with frame-rate-independent camera damping (exponential decay) so movement feels
  the same at every frame rate, and snap the camera on respawn.

## Fights

- Every attack has a warning, a moment when it commits, the hit, and an opening. The warning
  shape and end match the real hit. Give each attack type a distinct visual and audio cue
  readable in peripheral vision (`>= 300 ms` on heavy attacks, around half a second for a
  normal enemy, a second for a boss), and test telegraphs with sound off. A source that is
  off screen still gives a cue.
- **Hit stop.** Freeze **attacker and victim only, never the camera** (full-screen freeze
  reads as lag). Scale `30–90 ms` with damage on confirmed contact only — never during
  dodges, never on whiffed swings, and never on every pellet or tick of a rapid multi-hit
  attack.
- **Anticipation and follow-through.** Give attacks an `80–120 ms` pull-back wind-up,
  release at `~2×` speed, overshoot roughly `15%` past the target on an ease-out curve
  (never linear), and let cloth or hair lag behind.
- **Directional screen shake.** Shake along the hit vector with `~150 ms` decay and a hard
  amplitude cap (protect against motion sickness); never shake on every minor hit.
- **Mass-scaled knock-back.** Scale knock-back distance and hang time by enemy mass (light
  enemies launch in a slight arc; heavies barely budge) and add wall-impact thud plus dust
  instead of flat sliding.
- **Hit flash and directional particles.** Flash the struck victim white for `30–50 ms`
  (`~2` frames) synced with impact audio (`whoosh` before contact, `crack` on hit, low
  `thump` for body, ducking music `~2 dB` on critical hits); reserve a red edge vignette strictly
  for player damage (never mix them and never flash the whole screen). Emit particles in a
  cone along the force vector matched to material color, with gravity on debris but not on
  sparks.
- **Kill confirm punctuation.** Reserve brief `~200 ms` slow motion, a music duck with one
  deep note, and a physics loot pop for final, wave-ending, or boss kills — never every
  routine kill.
- **Forgiving hurtboxes.** Sit the player's damage zone slightly inside the visible
  silhouette (trim loose clothing, hair, and corners while keeping the torso honest).
- **Animation cancels.** Let players dodge-cancel recovery after a confirmed hit while
  keeping missed swings committed. Deactivate the old attack hitbox the instant the
  cancel begins.
- **Invincibility frames (`i-frames`).** Tie safe frames visibly to the tuck/dodge apex,
  restore vulnerability as the character stands up, and explicitly test lingering area
  attacks against the expiry frame.
- **Bullet magnetism.** Within a narrow reticle cone, nudge aim toward visible targets
  in range (skip targets behind cover or two equidistant targets). Draw the tracer along
  the corrected path and expose an assist toggle.
- **Last-chance health.** When a player above a safe health threshold takes a lethal
  blow, optionally leave `1 HP` with brief burst-grace once per encounter. Never reset
  that mercy charge from a tiny heal.
- **Delayed health bars.** Drop the solid fill immediately on damage; hold a pale
  damage strip across rapid hits so combos read as one burst before easing down.
- **Attack slots and offscreen attacks.** Cap simultaneous attackers (see
  [genres and AI](genres-and-ai.md#2-enemy-and-npc-ai-craft)) and release slots
  immediately on attack end, interrupt, or death. Give offscreen threats a directional
  sound and edge warning, and reposition hidden enemies if the player turns away so
  camera-spinning cannot freeze combat.
- Check that a player who dodged can reach the opening in time. Find the longest wait with
  nothing to decide.
- Teach a boss rule somewhere safe before it can kill.
- If enemies die before they act, change spacing and arrival before you add health.
- **Turn a feel complaint into a count.** "Fights look messy" becomes overlapping silhouettes
  at contact, shots that pass through another enemy, or attackers out of place when control
  returns. Count it over `15–30` bot fights on fixed seeds, before and after, then judge clips.
  A better count does not overrule a worse-looking clip.
- **Stage melee in open ground.** When the target stands in a pack, let it step forward, let
  neighbors make room, and keep the time to contact the same. Measure a ranged line from the
  hand, not from the body center.
- **Every hit gets an answer.** Blocked hits and spells with no damage still move the target a
  little. Put damage numbers beside the body and away from other enemies.
- **Watch total waiting time.** Each polish step adds a short wait. Track the time the player
  cannot act over the same bot fights, against an early build, and win it back from pauses and
  input queuing before you cut hit reactions.

## Rewards

- Simulate hundreds of players with fixed seeds: short sessions, one-weapon fans, nearly
  complete collections. Look at the longest drought and the time to the first useful drop,
  not the average.
- Limit bad luck, and make the first reward a clear upgrade. The odds you show are the odds
  you use.
- Tell tiers apart by shape, sound, and light as well as by color.
- **Animated rewards.** Fly earned currency or loot to its counter, count the total up
  over `~400 ms` with a brief scale pop (`1.0 → 1.25 → 1.0`) and rising pitch — never
  update reward counters silently in one jump.
- **Pickup magnetism.** Pull nearby coins or drops smoothly toward the player's live
  position once inside a clear radius and unobstructed by walls. Keep the radius tight
  so players never loot across unreachable gaps.
- In a group, each player gets their own rewards.

## Failure, pause, and saves

- Go from defeat to control in about a second, close to the first real decision. Reset
  moving platforms, enemies, and abilities together so retries match the initial timing.
  Skip repeated fades, dialogue, and long run-backs — on the fifth try, walking back
  teaches nothing.
- Pause stops every rule: timers, cooldowns, spawns, and scripted waits. Menus keep their own
  clock.
- Start each run from one function that builds all of its state. Clearing fields one at a time
  always misses one.
- Every scripted wait can finish, be skipped, or time out, and each ends with the player in
  control. Test a skip, a fall, and a quit at each step.
- Write saves atomically with backups and schema migrations; see
  [architecture](../../create/references/architecture.md#4-crash-safe-saves-and-cloud-sync).

## Playing together

For authority, reconnection, duplicate-message safety, and lobby tiering, see
[multiplayer](../../create/references/multiplayer.md). Test a drop before and after a
reward, during a loading screen, and when the host leaves.

## Hints and warnings

- Help a player who is stuck, not one who stands still and looks around. Show the current
  key or button, and drop the hint if the player has already solved it.
- Give a warning one condition to start and a different one to stop, so that it does not
  flicker at the edge. It must come early enough to act on.

## Teach, test, twist

Introduce one variable at a time (safe teach → clean test → single twist → combine);
see [level design](level-design.md#2-teach-test-twist-combine).

- **Wave-power spacing.** After a player earns an upgrade or masters a new skill, let
  them *feel* that power across a brief challenge window before scaling enemies up —
  immediate `1:1` enemy scaling erases the sense of growth.
- **Fair-failure check.** Verify every loss has a readable telegraph, clear cause of
  death, a concrete player action that would have changed the outcome, instant retry,
  and new knowledge gained.

## Core mechanical levers (pick the few that fit)

Small structural rules often carry more replay value than extra content:

- **Press your luck:** grow an at-risk pot with each success, keep a manual bank button
  always open, and make losing wipe the at-risk pot. Avoid auto-banking, which removes
  the decision.
- **One resource, two uses:** feed both survival and offense from one scarce gauge
  earned by active play (not passive waiting) so players rarely afford both.
- **Perfect timing windows (`80–120 ms`):** nest a high-payoff perfect window inside a
  forgiving normal window with a clear audio-visual cue so novices still succeed while
  skilled players chase mastery.
- **Pick one of three + tag-driven synergy:** offer three behavior-changing upgrades
  (never three of the same type), tag items so combinations multiply instead of only
  adding, and allow a few playful power spikes instead of flattening every build.
- **Hard counters and mixed groups:** build a clear three-way counter loop and spawn
  mixed squads so no single tactic solves every fight.
- **Power spikes and closing space:** reward sustained pressure with brief countdown
  role-reversals (rare enough to stay special), and use announced stepped safe-zone
  shrinks when matches need convergence.
- **Systems that collide:** write global rules (for example, fire burns grass, wind
  spreads fire) instead of one-off scripts, and leave fair clever player solutions in.

## Edge-case craft checks

Before calling a playable slice or milestone done, verify these common failure seams:

- **Aligned collision & rider sync:** align solid collision surfaces with visible art
  (test ledges from both directions) and draw moving riders and platforms on the same
  tick so mismatched refresh and physics rates never split them.
- **Live-binding onboarding & quiet exploration:** demonstrate controls using the
  player's *current remapped bindings*, and allow curious players to stand still and
  explore without premature spoiler hints.
- **Telegraphed off-screen threats & active squads:** signal attacks from off-screen
  or occluded attackers early enough for a real counter-choice, and verify enemy
  groups actually get meaningful actions before fights end.
- **Reward drought & non-hue clarity:** simulate short-session drop histories so
  unlucky players do not finish empty-handed, and distinguish reward tiers by shape
  and silhouette as well as color.
- **Retry commute & cold-start warm-up:** measure travel time back to the challenge on
  the fifth failure (cut dead commute), and warm up first-use VFX/shaders on cold start
  to avoid visible hitches.
