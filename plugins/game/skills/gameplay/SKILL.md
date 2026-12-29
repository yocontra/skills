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

## One more go

People come back to a game that respects them and always leaves something almost done.

- The first ten seconds are play, not a menu or a lecture. Teach by letting the player do
  the thing where it is safe to fail.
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
regulators act on them. For nested loops, positive/negative feedback balance, streaks,
session runway, and lift-measured push re-engagement, see
[engagement, feedback loops, and retention](references/engagement-and-loops.md). For
detecting bounce/churn moments and offering honest saves (empty runway, Day-0 FTUE,
close-loss lifelines, lapse-episode pushes, daily watchdog), see
[churn and retention saves](references/churn-and-retention-saves.md). For ethical
adaptive difficulty, solvability guards, and disclosed bots, see
[adaptive difficulty and fair play](references/adaptive-difficulty-and-reengagement.md).
For multi-week lapsed return flows, push opt-out win-back, pre-widget priming,
anti-repetition pacing, invite ranking, and rules vs. ML, see
[lifecycle surfaces and pacing](references/lifecycle-surfaces-and-pacing.md).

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

- The action the player repeats most deserves the most care. Its sound has to please the
  thousandth time: short, soft at the edges, slightly varied in pitch and sample.
- Let sound carry progress. A rising pitch over a streak, a chord that resolves on the
  win, and layers that join the music as tension grows all make success audible.
- Layer impacts with a low body (under 80 Hz) plus a short high click peaking on or one
  frame after visual contact, never before. Trim leading silence (often 80–120 ms) from
  stock clips.
- Line up the transient, the visual contact, and the haptic peak. A few tens of
  milliseconds apart reads as mush. Preload short sounds and prepare the haptic engine.
  When you cannot hear the build directly, export a spectrogram image to check onset
  alignment against contact frames.
- Haptics are a language. Give each meaning its own texture (tick, thud, buzz, swell), use
  them sparingly, and stay silent when nothing happened. Design for the hardware: phone
  actuators, controller rumble, and trigger motors feel nothing alike, and a TV remote has
  none.
- Mix so that threats and feedback cut through, duck the music 8–10 dB on major hits with
  a short recovery (~0.2 s) through one shared room reverb, and let silence work. For
  seamless audio loops, render three cycles and slice the middle so reverb tails wrap
  cleanly. Limit how many copies of a sound can play at once, muffle what is behind a
  wall, and match the platform's loudness target.
- Send every cue through one table that maps an event to its sound, haptic, and priority, so
  that a small tick never masks a warning or a win. See
  [audio-haptic feel and reward](references/audio-haptic-feel-and-reward.md) for the
  research-backed synthesis, combo scale, `< 20 ms` binding, and haptic vocabulary rules.
- Respect the mute switch and other apps' audio. Give shake, flash, haptics, music, and
  effects their own controls, and never make any of them the only signal.

## Systems

For movement, fights, rewards, retry and saves, co-op, and hints, see
[systems that hold up](references/systems.md). Read it when you build one of these, or when
play breaks at an edge. For narrative/dialogue, PCG/roguelites, puzzle, strategy/sim/RPG,
and enemy AI craft, see [genres and AI](references/genres-and-ai.md). For cross-platform
input layers, deadzones, glyphs, and haptics, see
[input and haptics](../create/references/input-and-haptics.md). For level metrics, pacing
curves, and reachability validation (`level_validate.ts`), see
[level design](references/level-design.md). For mixer buses, loudness/peak targets, codec
budgets, OS session recovery, and `audio_lint.ts`, see
[audio engineering](references/audio.md). For dopamine-aligned SFX synthesis,
synchronized `< 20 ms` haptics, and anti-fatigue recipes, see
[audio-haptic feel and reward](references/audio-haptic-feel-and-reward.md). For
multidisciplinary game-feel science (`RPE`, `SDT`, Flow, habituation, subtraction) and
the feel-prototyping swarm workflow, see
[game-feel science and prototyping](references/game-feel-science.md). For clear,
concise, engaging in-game copy, formatted and humanized numbers, tooltips, buttons, and
FTUE hints, see [in-game copywriting](references/game-copywriting.md).

Tune with live values and change one at a time. Keep motion independent of frame rate, or
the feel will change on every machine.

Report the verdict first, then the evidence, what you changed, and what to put in front of
real players.
