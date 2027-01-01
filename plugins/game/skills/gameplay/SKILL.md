---
name: gameplay
description: Design, tune, or judge how a game plays — core loop, feedback loops, churn/bounce saves, retention, touch controls, game feel, copywriting, sound and haptics, camera, combat, difficulty, onboarding. Use for "is this fun?", "why is it boring?", "users bouncing", "hits have no impact". Full plan → create.
argument-hint: "[game, mechanic, or question]"
effort: high
---

$ARGUMENTS

# Gameplay

A beautiful game can still be dull. Your most useful job here is to be the one who says
so, with a reason and a fix.

[The bar](../../shared/bar.md) holds the fixed outcomes (a dropped frame is a feel bug).
Everything else here is guidance and starting defaults — adapt to the game and use
stronger methods when available. For generated music, effects, and voices, see
[tools](../../shared/tools.md).

## What is the game?

State the core loop in one sentence: what the player does, what they risk, what they get,
and why they do it again. If you cannot, that is the first problem. Before adding rules,
scores, or win states, run the **toy test** (*Lens of the Toy*, Jesse `Schell`): is
manipulating the core object or move inherently satisfying on its own? Prove the loop
with plain shapes before art covers it. Ten good minutes are worth more than a long
design document, so write down only what someone will build from.

Check **Elemental Tetrad** alignment when a prototype feels strangely off: mechanics,
story, aesthetics, and technology should reinforce one another (for example, snappy
arcade physics can clash with sluggish realistic visuals).

## Play it, then say what is true

Play the build with real inputs: as a newcomer who reads nothing, as someone good at it,
and as someone trying to break it. Note when you made an interesting choice and when you
were only waiting or walking. The long gaps are where it is boring.

Common causes: one best answer to every situation, no **risk-reward fork** (a safe,
low-reward path paired against a risky, high-reward one — `Schell`'s `triangularity`), no cost for failure or too
much of it, rewards that change nothing, nothing new after the first minute, and a goal
the player cannot see. Audit mechanics with the **Lens of Elegance**: favor elements doing
two or three jobs (goal, navigation, risk, pacing) and cut or merge single-purpose bloat.
When weighing odds or rewards, compare actual **expected value (`EV`)** with how those
odds *feel* (players routinely treat a `75%` miss streak as rigged and weigh small losses
more heavily than equal gains) without hiding true probabilities. Lead with the biggest
cause. Do not soften it, and do not bury it in a list of small bugs.

An agent can find dead time, confusion, broken states, and slow response. It cannot feel
fun. Say which of your judgments are measured and which are taste, and name the question
that needs a human player.

Also run two quick sanity checks during play:

- **Fantasy-native verbs:** name player-facing mechanics and visual cues after the
  world's fantasy rather than abstract geometry or engine internals (such as frustum
  cones or raw debug labels).
- **Anti-spreadsheet economy:** keep core economies to `3–4` punchy, visually legible
  resources instead of compounding interest calculators, tax brackets, or accounting
  ledgers (unless financial accounting is the core fantasy).

## One more go

People come back to a game that respects them and always leaves something almost done.

- **Teach in 3 seconds.** The first ten seconds are play, not a menu or a lecture: put
  one verb on the first screen with a ghost finger or directional cue that clears on
  first success, zero multi-popup manuals, and a fail-safe first 10 seconds before
  introducing a second mechanic.
- Ask for a real choice often: risk against reward, now against later. Then show what it
  did.
- Keep difficulty near the edge of the player's skill, with a rhythm of tension and rest.
  Retry is instant, and a loss shows how close it was.
- Layer the goals: this moment, this run, this week. Let progress open new ways to play,
  not only bigger numbers.
- Surprise needs a pattern to break. Bring in one new idea at a time, then combine them.
- End a session at a natural high point with a clear next thing to want.

Pull comes from mastery, curiosity, and anticipation. Do not get it from guilt, fake
timers, hidden odds, or punishing a day off. Players leave over those, and stores and
regulators act on them. For nested loops, economy balance, streaks, session runway, anti-repetition pacing, and
async social/referrals, see [engagement and loops](references/engagement-and-loops.md).
For bounce/churn saves, reconciled push policy, lapsed return flows, opt-out win-back,
and pre-widget priming, see [churn and retention saves](references/churn-and-retention-saves.md).
For ethical adaptive difficulty, solvability guards, and disclosed bots, see
[fair play and DDA](references/fair-play-and-dda.md).

## Feel

- Response first. The game answers an input on the next frame it can, even if the full
  action takes longer. Forgive near misses with input buffering, coyote time, and generous
  hitboxes in the player's favor.
- Impact is many small things on one moment: anticipation, a short hit stop, recoil,
  particles, sound, haptics, and a camera kick. Scale them to the event. If every hit is
  huge, none is.
- Weight comes from acceleration curves, not from input delay. Falling faster than rising
  usually fixes a floaty jump.
- The camera shows what the next decision needs, never clips or jerks, and never fights
  the player.
- Make danger readable before it lands. A fair death is one the player can explain.

## Touch controls

Do not start from a virtual joystick. It copies a controller without the edge that a thumb
can feel, it hides the screen, and holding a thumb out and pressed for a whole session
strains the hand. Look for a scheme that belongs to touch:

- Tap or drag to where you want to go, or drag the character itself.
- Swipe, flick, or draw a path. Aim by pulling back and letting go.
- Move automatically and let the player choose when to turn, jump, or strike.
- One thumb for the whole game, or play in turns.
- Attack, pick up, and interact by context, so that fewer buttons exist.

Prototype two or three of these before you settle. Prefer taps and short drags to constant
pressure, let thumbs rest between moments, avoid rapid tapping, and allow either hand.

If the game cannot work any other way, a joystick is acceptable: one stick on the left and
two or three buttons on the right, no more. Let the stick appear where the thumb lands, keep
its travel short, make the camera follow by itself or by a drag, and let players move and
resize everything. When a controller connects, use it and hide the touch controls. Sizes and
foldables are in [phones and foldables](../visuals/references/mobile.md).

## Sound and haptics

- Cover the five core verbs first (`tap`, `collect`, `hit`, `win`, `lose`) before visual
  polish so nothing ships silent. The action the player repeats most deserves the most
  care: short, soft at the edges, and varied slightly in pitch and sample so it pleases
  the thousandth time.
- Let sound carry progress (rising streak pitch, resolving win chord, tension layers) and
  align audio transient, visual contact, and haptic peak tightly (`< 20 ms`). Preload
  short sounds and pre-warm the haptic engine.
- Keep every cue in one semantic table (`ui_tick`, `hit_confirm`, `heavy_impact`,
  `charge_swell`, `combo_tick`, `reward_bloom`, `error_thump`) with priority so a tick
  never masks a warning or a win. See
  [audio-haptic feel and reward](references/audio-haptic-feel-and-reward.md) for SFX
  layering, mix ducking, reverb, `< 20 ms` sync, and ethical reward rules, and
  [audio engineering](references/audio.md) for bus graphs, loudness targets, codecs, and
  OS session recovery.
- Respect the mute switch and other apps' audio. Give shake, flash, haptics, music, and
  effects their own controls, and never make any of them the only signal.

## References

- [Systems that hold up](references/systems.md): movement, fights, rewards, retry, saves, and core mechanical levers.
- [Genres and AI](references/genres-and-ai.md): narrative, PCG/roguelites, puzzle, strategy/sim/RPG, and enemy AI craft.
- [Level design](references/level-design.md): metrics, pacing curves, 20 spatial craft patterns, reachability, and `level_validate.ts`.
- [Engagement and loops](references/engagement-and-loops.md): nested loops, sinks/faucets, streaks, anti-repetition pacing, and social/ghost replay.
- [Churn and retention saves](references/churn-and-retention-saves.md): bounce detection, reconciled push policy, lapsed return flows, opt-out win-back, and widgets.
- [Fair play and DDA](references/fair-play-and-dda.md): ethical adaptive difficulty, solvability invariants, and disclosed bots.
- [Audio engineering](references/audio.md): bus graph, loudness/peak targets, codecs, OS recovery, and `audio_lint.ts`.
- [Audio-haptic feel and reward](references/audio-haptic-feel-and-reward.md): research-backed SFX synthesis, combo scales, `< 20 ms` binding, and haptic vocabulary.
- [Game-feel science](references/game-feel-science.md): `RPE`, `SDT`, Flow, habituation, subtraction, `Swink` triage, and feel-prototyping swarm.
- [In-game copywriting](references/game-copywriting.md): concise UI copy, formatted/humanized numbers, tooltips, buttons, and FTUE hints.
- [One-page system design](../create/references/one-page-design.md): system index, branching timelines, state-changing loops, entrance/exit routing, fair attack timing, resource chains, interaction matrices, and cold-read reviews.
- [Input and haptics](../create/references/input-and-haptics.md): cross-platform action layers, deadzones, glyphs, and platform haptic APIs.

Tune with live values and change one at a time. Keep motion independent of frame rate, or
the feel will change on every machine.

Report the verdict first, then the evidence, what you changed, and what to put in front of
real players.

## Next step

Once the plain-shape core loop pulls players back for another go, move to
[visuals](../visuals/SKILL.md) for the vertical slice, [monetize](../monetize/SKILL.md)
for economy/SDK wiring, then [test](../test/SKILL.md) and
[playtest](../playtest/SKILL.md) before shipping.
