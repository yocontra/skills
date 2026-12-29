# Gratifying SFX and synchronized haptics (research-backed)

Sound and touch are not decoration added after gameplay — they are the primary loop
confirming skill, momentum, and reward. This guide translates peer-reviewed neuroscience,
auditory perception, and PhD haptics research into concrete synthesis, mixing, timing, and
ethical boundaries.

For mixer buses, loudness targets, codecs, and OS session recovery, see
[audio engineering](audio.md). For cross-platform input contexts and platform haptic
APIs, see [input and haptics](../../create/references/input-and-haptics.md).

## Contents

- [1. Research foundation (papers and PhD theses)](#1-research-foundation-papers-and-phd-theses)
- [2. Gratifying SFX engineering recipes](#2-gratifying-sfx-engineering-recipes)
- [3. Synchronized haptics design (`< 20 ms` binding)](#3-synchronized-haptics-design-20-ms-binding)
- [4. Ethical boundaries (honest gratification only)](#4-ethical-boundaries-honest-gratification-only)

## 1. Research foundation (papers and PhD theses)

<!-- vale off -->
| Study / thesis | Core finding | Design takeaway |
|---|---|---|
| **Salimpoor et al. (2011, *Nature Neuroscience*)** | PET + fMRI (`[11C]raclopride`) showed **caudate** dopamine rises during musical *anticipation*, while **nucleus accumbens** dopamine peaks at *resolution*. | Build short anticipation swells before rewarding impacts rather than firing isolated flat chimes. |
| **Ferreri et al. (2019, *PNAS*)** | Causal pharmacological test (`levodopa` vs. `risperidone`) proved dopamine directly scales auditory pleasure and physiological arousal. | Reward audio directly shapes felt enjoyment and arousal — treat it as core gameplay craft. |
| **Koepp et al. (1998, *Nature*)** | First *in vivo* human PET evidence of striatal dopamine release during goal-directed video game play, scaling with player performance. | Tie richer, brighter sonic payoff directly to player mastery and skill milestones. |
| **Schultz et al. (1997, *Science*) & Gold et al. (2019, *PNAS*)** | Dopamine neurons encode **Reward Prediction Error (`RPE`)** — positive surprises spike response; flat repetition habituates. | Reserve dramatic flourishes for meaningful escalation and rare beats; vary everyday cues slightly. |
| **Cheung et al. (2019, *Current Biology*)** | Pleasure peaks at the non-linear **uncertainty × surprise** sweet spot (resolving high tension cleanly, or surprising pleasantly). | Use tension-building cues before high-stakes actions, then resolve into clean consonant harmony. |
| **Huron (2006, *Sweet Anticipation*, `ITPRA`)** | Five-phase expectation cycle: Imagination, Tension, Prediction, Reaction, Appraisal. | Separate setup ticks (Tension), crisp hit confirmation (Reaction), and resonant tail (Appraisal). |
| **Jørgensen (2007 PhD, Copenhagen), Grimshaw (2007 PhD, Waikato), Collins (2008/2013), Nacke et al. (2010)** | Game audio operates as functional agency feedback, acoustic ecology, and measurable arousal (skin conductance / EMG). | Every core action, hazard, and resource change needs a distinct, immediately readable sonic identity. |
| **Dixon, Collins, Harrigan, & Fugelsang (Waterloo)** | Celebratory audio acts as a powerful secondary reinforcer that can mask net losses as wins (`LDW`s). | **Hard ethical rule:** never play win chimes or celebratory haptics on net-negative outcomes. |
| **Altinsoy (2006 PhD, Ruhr-Universität Bochum)** | Auditory-tactile simultaneity window is asymmetric and tight (`~25 ms` audio lead, `~50 ms` audio lag). | Align audio transient and haptic onset within **`< 20 ms`** (same frame) so they fuse as one hit. |
| **Spence (cross-modal crispness) & Kuchenbecker (Penn Haptic Texture Toolkit)** | High-frequency attack transients plus decay shape strongly drive perceived hardness, crispness, and material weight. | Match crisp high-band clicks to hard/sharp contacts and warmer low-mid bodies to heavy/soft ones. |
| **Seifi (2017 PhD, UBC) & Schneider (2017 PhD, UBC)** | Players parse structured haptic languages (`HX` design: sharpness, envelope, rhythm), not raw constant buzz. | Build a small named haptic vocabulary mapped to event meaning, never generic vibration spam. |
<!-- vale on -->

## 2. Gratifying SFX engineering recipes

### Three-layer cue anatomy

Build key impact and reward cues from three focused layers:

1. **Attack transient (`0–15 ms`):** crisp `2–6 kHz` click, tap, or crack with leading
   silence trimmed to **`<= 15 ms`** so contact lands on the exact visual frame.
2. **Body (`120–900 Hz` + optional `45–80 Hz` sub-thump):** tonal weight matching object
   material (woody marimba, glass bell, stone clack, brass ring). Keep sub-thumps short
   (`50–120 ms`) so mixes never turn muddy.
3. **Consonant tail (`150–600 ms`):** clean harmonic resolution using pure intervals
   (major 3rd, perfect 5th, or octave) for wins and progress, letting the tail breathe.

### Anticipation -> Breath -> Resolution arc

Translate Salimpoor/Huron findings directly into milestone and climax cues:

- **Anticipation (`150–450 ms`):** rising filtered noise swell, subtle pitch glide, or
  tightening rhythmic ticks (engages anticipation / caudate response).
- **Micro-breath (`15–40 ms`):** brief sliver of silence or quick `8–10 dB` dip in
  ambience/music right before peak impact so the hit punches far harder without raising
  peak volume.
- **Resolution (`200–700 ms`):** crisp attack transient + consonant chord/octave bloom
  (engages peak resolution / `nucleus accumbens` response).

### Escalating combo and streak pitch ladder

Make progress audible without forcing eyes onto a counter:

- Step consecutive combo/streak hits upward along a **pentatonic or major scale**
  (`+1–2` semitones per step) so every hit stays musically consonant.
- Cap pitch climb around **`+12` semitones**, then add a **harmonic octave bloom** or
  bright chime shimmer on the climax step instead of climbing into piercing frequencies.
- Reset cleanly after the combo window expires; avoid harsh descending "failure" buzzes
  for minor neutral timeouts.

### Anti-fatigue micro-variation

Players hear the core action hundreds or thousands of times per session:

- Ship **`3–5` round-robin variations** per repeated cue (avoid firing the identical sample
  back-to-back).
- Apply subtle random pitch jitter (`±3–6%`) and gain jitter (`±1.5 dB`).
- Tame `2.5–4 kHz` ear-fatigue peaks on frequently looped actions; reserve bright sheen
  for earned rewards.

### Event-scale hierarchy

| Tier | Example | Duration | Spectral & pitch cue | Music duck | Haptic pairing |
|---|---|---|---|---|---|
| **Micro UI** | Tab, hover, toggle | `25–60 ms` | Soft muted click, low `2–4 kHz` edge | None | Optional `ui_tick` |
| **Core action** | Tile snap, step, light tap | `60–140 ms` | Round-robin body + crisp `<= 15 ms` click | None | `hit_confirm` |
| **Combo step** | Chain `x2`..`x8`, coin run | `120–260 ms` | Ascending pentatonic/major pitch ladder | None / `-2 dB` | `combo_tick` |
| **Major clear / win** | Wave clear, boss phase, puzzle solved | `450–900 ms` | Anticipation -> breath -> consonant 5th/octave chord | `-8` to `-10 dB` (`~0.2 s` release) | `reward_bloom` |
| **Milestone / rare drop** | New record, legendary unlock | `900–1,800 ms` | Full `ITPRA` swell -> silence gap -> harmonic fanfare | `-10 dB` (`~0.4 s` release) | `charge_swell` -> `reward_bloom` |

## 3. Synchronized haptics design (`< 20 ms` binding)

Preload short PCM SFX into memory and pre-warm the haptic engine (`CHHapticEngine` on
iOS, `VibrationEffect` readiness on Android) before gameplay starts so the first tap
never misses the `~25 ms` audio-lead / `~50 ms` audio-lag simultaneity threshold.

### Semantic haptic vocabulary

Keep every call behind one named table mapped to intensity (`0–1`), sharpness (`0–1`),
and envelope shape:

| Cue | Intensity | Sharpness | Envelope / timing | Paired SFX |
|---|---|---|---|---|
| `ui_tick` | `0.25–0.35` | `0.75–0.85` | Single crisp transient (`10–15 ms`) | Soft UI click |
| `hit_confirm` | `0.45–0.60` | `0.65–0.80` | Tight pop synced within `< 20 ms` of contact | Core action click + body |
| `heavy_impact` | `0.85–1.00` | `0.25–0.45` | Short punch + `60–110 ms` decaying rumble | Sub-thump (`45–80 Hz`) + crack |
| `charge_swell` | `0.20 -> 0.80` | `0.20 -> 0.70` | Continuous rising ramp (`150–450 ms`) | Anticipation swell |
| `combo_tick` | `0.35 -> 0.75` | `0.60 -> 0.90` | Transient scaling up with combo tier | Ascending scale chime |
| `reward_bloom` | `0.70 -> 0.90 -> 0.20` | `0.75 -> 0.45` | Crisp burst + double-pulse shimmer tail | Consonant chord / octave |
| `error_thump` | `0.45–0.55` | `0.15–0.25` | Two dull low pulses (`60 ms` apart) | Low muffled muted thud |

### Platform adaptation, anti-numbness, and accessibility

- **iOS (Core Haptics `.ahap`):** pair `HapticTransient` events for crisp attack peaks
  with `HapticContinuous` curves for swells and decaying tails; restart engines cleanly
  after moving to the background or calls.
- **Android (`VibrationEffect.Composition`):** detect actuator capability at runtime.
  Linear resonant actuators (LRA) render `PRIMITIVE_TICK` / `PRIMITIVE_CLICK` sharply;
  cheap budget ERM motors buzz sluggishly — shorten or drop minor `ui_tick` pulses on ERM
  hardware so phones do not feel noisy or cheap.
- **Controllers (DualSense / Switch / Xbox):** route sharp pops to high-band actuators /
  HD Rumble and heavy impacts to low-band motors; add a global adaptive-trigger intensity
  toggle to avoid hand fatigue.
- **Rate-limit rapid bursts:** cap haptic triggers at **`<= 8–10` per second**. Coalesce
  rapid coin showers or particle hits into crisp rhythmic pulses so skin receptors never
  numb out.
- **Accessibility and control:** respect hardware mute switches, expose separate
  **Music**, **SFX**, **VO**, and **Haptics** controls/toggles, and never make audio or
  vibration the sole readable gameplay signal.

## 4. Ethical boundaries (honest gratification only)

<!-- vale off -->
Research by Dixon, Collins, Harrigan, and Fugelsang shows celebratory audio cues trigger
strong physiological arousal and can make players misread losses as wins:
<!-- vale on -->

- **No Losses Disguised as Wins (`LDW`s):** never play rising celebratory chimes, fanfare
  chords, or `reward_bloom` haptics on net-negative outcomes, partial consolation
  returns, or failed pulls.
- **Keep escalation truthful:** tie ascending harmonic ladders and rare `RPE` flourishes
  exclusively to genuine player skill, real progress, and honest discoveries — never to
  mask real-money spend losses.
- **Verify onset alignment visually when headless:** export a short spectrogram or
  waveform overlay alongside contact frames when you cannot listen on physical hardware
  directly.
