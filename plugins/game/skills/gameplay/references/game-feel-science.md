# Game-feel science and prototyping swarm

Use this guide when elevating a game's satisfaction, responsiveness, immersion, and
emotional payoff beyond surface-level particles. It connects peer-reviewed neuroscience,
psychology, auditory perception, and industry craft into a repeatable research-and-prototype
workflow that preserves each game's unique identity.

For synthesis, `< 20 ms` haptic binding, and ethical audio rules, see
[audio-haptic feel and reward](audio-haptic-feel-and-reward.md). For concrete movement,
combat, forgiveness, and retry rules, see [systems that hold up](systems.md).

## Contents

- [1. Multidisciplinary research foundation (8 domains)](#1-multidisciplinary-research-foundation-8-domains)
- [2. The 4-phase interaction arc (`Anticipation → Execution → Feedback → Aftermath`)](#2-the-4-phase-interaction-arc-anticipation-execution-feedback-aftermath)
- [3. Six Metrics triage and response curves (`Swink`)](#3-six-metrics-triage-and-response-curves-swink)
- [4. Scientific evidence vs. creative hypotheses](#4-scientific-evidence-vs-creative-hypotheses)
- [5. Game-feel research and prototyping swarm protocol](#5-game-feel-research-and-prototyping-swarm-protocol)

## 1. Multidisciplinary research foundation (8 domains)

<!-- vale off -->
| Domain | Key evidence & sources | Core takeaway for game design |
|---|---|---|
| **1. Dopamine, anticipation, and `RPE`** | Schultz et al. (1997, *Science*); Berridge & Robinson ("wanting" vs. "liking"); Knutson (`MID` task, `NAcc` anticipation); Koepp et al. (1998, *Nature*, human striatal dopamine during play); see also Salimpoor (2011) & Ferreri (2019) in [audio-haptic feel and reward](audio-haptic-feel-and-reward.md). | Dopamine tracks **Reward Prediction Error (`RPE`)** and *incentive salience* ("wanting"), spiking during anticipation and surprise rather than flat repetition. Separate anticipation pull from genuine hedonic payoff ("liking"). |
| **2. Intrinsic motivation & curiosity** | Ryan, Rigby, & Przybylski (2006, *Motivation and Emotion*, `SDT` & `PENS`); Charlton & Danforth (2007, high engagement vs. compulsion); Loewenstein (1994, Information-Gap Theory); Nicole Lazzaro (*Four Keys to Fun*: Hard/*fiero*, Easy, Serious, People). | Sustained joy comes from **Autonomy**, **Competence**, and **Relatedness** — target healthy **high engagement** (voluntary flow, mastery, joy), not pathological compulsion driven by guilt or withdrawal. Prime curiosity by revealing just enough context to frame a missing answer. |
| **3. Flow, challenge & mastery** | Csikszentmihalyi (*Flow*); Jenova Chen (2006 MFA thesis, *Flow in Games*); Sweetser & Wyeth (2005, *GameFlow*). | Keep skill and challenge in a dynamic band with clear immediate goals, unambiguous feedback, and distinct choices that reward mastery rather than mere stat inflation. |
| **4. Psychoacoustics & expectation** | See [audio-haptic feel and reward](audio-haptic-feel-and-reward.md#1-research-foundation-papers-and-phd-theses) (Huron `ITPRA`, Altinsoy `< 20 ms`, Spence crispness). | Fuse attack transients with tactile peaks within **`< 20 ms`** so eyes, ears, and hands read one physical event. |
| **5. Game feel & "juice"** | Steve Swink (*Game Feel*, 2008); Jonasson & Purho (*Juice It or Lose It*, 2012); Jan Willem Nijman / Vlambeer (*The Art of Screenshake*, GDC 2013); Hicks, Gerling, & Dickinson (*Good Game Feel*, `DiGRA`/`CHI`). | Cascading audiovisual feedback boosts perceived competence and effectance, but research shows unguided juice is a **double-edged sword** that can blur clarity and degrade performance. |
| **6. Visual perception & temporal dynamics** | Human motor control (`< 100 ms` input-to-photon agency vs. `150–250 ms` choice reaction); Masahiro Sakurai (hitstop & anticipation); Maddy Thorson (*Celeste* forgiveness mechanics). | Respond visually on the first possible frame. Use brief wind-ups, impact freeze frames (`hit stop`), and forgiveness windows (`coyote time`, buffers, corner nudges) to bridge biological latency. |
| **7. Emotional pacing & subtraction** | Michael Booth / Valve (*Left 4 Dead* AI Director, GDC 2009: Build Up → Sustain Peak → Peak Fade → Relax); Fumito Ueda (*Design by Subtraction*); Loewenstein (1994). | Peak intensity means nothing without contrast and recovery valleys. Stripping away clutter, `HUD`, or competing noise often produces a stronger emotional peak than adding more effects. |
| **8. Habituation & cognitive overload** | Rankin et al. (2009, neurobiology of habituation: specificity, inter-stimulus intervals, spontaneous recovery); John Sweller (Cognitive Load Theory: intrinsic, extraneous, germane load). | Constant, unvaried bursts habituate neural response and exceed working-memory capacity (`extraneous load`), causing sensory fatigue. Vary everyday cues subtly and reserve big flourishes for earned peaks. |
<!-- vale on -->

## 2. The 4-phase interaction arc (`Anticipation → Execution → Feedback → Aftermath`)

Audit every emotionally meaningful interaction across all four phases so audio, visuals,
animation, physics, camera, environment, `UI`, controls, haptics, and timing reinforce
one another instead of fighting for attention:

| Phase | Player experience | System coordination |
|---|---|---|
| **Anticipation** | Tension, readability, intent | Clear wind-up silhouette, rising sound swell (`150–450 ms`), camera framing or lead, subtle environmental cue, `charge_swell` haptic ramp. |
| **Execution** | Agency, fairness, weight | Same-frame visual response (`< 100 ms` round-trip), input buffering, `coyote time`, animation cancels, snappy acceleration curves, forgiving collision. |
| **Feedback** | Impact, truth, delight | Brief `hit stop` (`~3` frames on real contact), micro-breath silence dip (`15–40 ms`), `< 20 ms` audio/haptic fusion, directional particles, recoil, camera kick scaled to event tier. |
| **Aftermath** | Relief, appraisal, pull | Consonant harmonic tail, lingering environmental marks/debris, smooth delayed-drain bar, settling pose, recovery breath, and clear next decision or instant retry. |

### Addition vs. subtraction

Before piling on more stimuli, test the opposite move:

- **Add** when an input feels dead, a threat arrives unreadable, or a rare milestone lacks
  weight relative to everyday actions.
- **Subtract** when everything screams at the same volume, rapid bursts blur into mud,
  `HUD` text interrupts emotion, or silence before a decisive hit would punch harder than
  another layer of shake and sparks.

## 3. Six Metrics triage and response curves (`Swink`)

Before piling on particles or shake when controls feel dead, diagnose the weakest of
Steve `Swink`'s six game-feel levers: **(1) Input** (signal granularity and device feel),
**(2) Response** (mapping curve over time), **(3) Context** (spatial ratios between
avatar size, speed, and obstacle spacing), **(4) Polish** (AV/haptic emphasis),
**(5) Metaphor** (whether the art sets honest mass/friction expectations), and
**(6) Rules** (risk/reward tension shaping control choices).

- **Latency tiers:** `<= 50 ms` reads as instantaneous; `<= 100 ms` stays inside one
  perceptual cycle for direct control; `>= 200–240 ms` breaks direct manipulation
  (perception `~100 ms` + cognition `~70 ms` + motor `~70 ms`).
- **ADSR movement envelopes:** tune movement curves like a synth envelope — **Attack**
  (ramp to peak speed), **Decay** (settling from burst), **Sustain** (steady top speed),
  and **Release** (friction or deceleration tail after input ends). Binary buttons and
  mobile taps can gain **pseudo-analog** nuance by mapping hold duration to force, arc,
  or release power.
- **Metaphor-physics alignment:** stylized metaphors forgive snappy non-Newtonian turns
  and mid-air reversal; photorealistic weight makes identical tuning feel cheap.

## 4. Scientific evidence vs. creative hypotheses

Never blur peer-reviewed findings with taste:

- **Evidence (cite source or measurement):** physiological windows (`< 20 ms` cross-modal
  fusion, `< 100 ms` agency), measured frame times, input-to-photon latency, error/retry
  rates, playtest timestamps, and published findings (`RPE`, `SDT`, habituation).
- **Creative hypotheses (label explicitly):** whether a specific hit-stop length, silence
  gap, camera pull, or harmonic scale elevates *this* game's mood and identity. Test
  hypotheses in real gameplay rather than arguing from theory alone.

## 5. Game-feel research and prototyping swarm protocol

When tasked with a deep, multidisciplinary overhaul of how a game feels:

1. **Play the build first.** Run real inputs as a newcomer and as an experienced player.
   Capture the game's identity, art direction, core loop, pacing, and an inventory of
   every meaningful interaction and emotionally significant moment (noting what works,
   what limits each moment, and what must *not* change).
2. **Spawn a parallel research swarm.** Assign independent read-only/research agents
   across the **8 domains** above (plus concrete breakdowns of successful games inside
   *and* outside the genre — GDC talks, postmortems, dissertations, and papers). Ask each
   agent to return cited evidence, concrete gaps in the current build, and subtraction
   opportunities alongside additions.
3. **Synthesize 2–3 fundamentally different creative directions.** For the highest-impact
   opportunities, propose distinct tonal and systemic options (for example: *taut tactile
   restraint* vs. *kinetic arcade cascade* vs. *atmospheric diegetic minimalism*) that
   honor the game's unique identity rather than applying generic copy-paste juice.
4. **Build functional prototypes and compare through actual play.** Implement the top
   directions behind toggles or isolated branches and evaluate them side by side against
   the baseline on six axes:
   - Immediate satisfaction
   - Long-term enjoyment (anti-habituation across repeated runs)
   - Responsiveness (measured frame times + perceived snap)
   - Readability (clutter, silhouettes, threat clarity)
   - Emotional impact (tension, relief, discovery, surprise)
   - Sensory fatigue (audio peaks, flash/shake load, eye/hand comfort)
5. **Cross-check and ship only what wins.** Label evidence vs. hypotheses, cut any
   addition that hurts readability or identity, verify performance budgets hold, and flag
   feel checks that still need human ears and hands.
