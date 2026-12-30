# Audio engineering and mix pipeline

Audio carries impact, spatial readability, and emotional pacing. Engineer a clean bus
graph, headroom rules, codec budgets, and OS interrupt recovery so the mix holds up on
phone speakers, earbuds, TVs, and web browsers alike.

For sound design and haptic feel principles, see [gameplay](../SKILL.md). For
research-backed gratifying SFX synthesis, combo scales, `< 20 ms` audio-haptic binding,
and ethical reward rules, see
[audio-haptic feel and reward](audio-haptic-feel-and-reward.md). For generated music,
SFX, and voice tools, see [tools](../../../shared/tools.md).

## 1. Bus graph and voice budgets

Route sounds through named mixer buses where your engine supports it (adapt names to
match the project):

```text
Master (limiter / platform loudness ceiling)
├── Music     (ducked on impacts, VO, and major stingers)
├── Ambience  (1–2 looping layers max, spatial or room-matched)
├── SFX       (priority-pooled, per-event cooldown + max concurrent copies)
├── VO        (dialogue / narration, ducks Music + Ambience)
└── UI        (soft edges, short, crisp, stays out of the way of warnings)
```

Scale concurrent voice budgets by hardware tier (for example, `6–12` SFX voices on
low-end phones, `16–20+` on desktop/console), cap identical cues per tick, and assign
priority levels so a coin tick does not steal a voice from a boss telegraph or win
fanfare.

## 2. Loudness, peak, and transient targets

| Asset type | Target loudness / peak | Rules |
|---|---|---|
| Music & VO (mobile/web) | `-16 LUFS` (`±1.5 LU`) | Keep stereo; duck `8–10 dB` under VO/major hits |
| Music & VO (console/TV) | `-24 LKFS` | Match platform cert guidelines |
| Paid IG Reels / video ads | `-14 LUFS` | Checked via `reels_check.ts` |
| SFX, ambience, stems | Peak-cap only (`-2.0 dBTP` target, avoid `> -0.3 dBTP`) | Avoid loudness-normalizing quiet ticks; cap boost at `~9 dB` to avoid lifting noise floors |
| Impact transients | Leading silence `<= 15 ms` | Trim `80–120 ms` stock padding so hit audio lands on the contact frame |

Check for baked-in waveform clipping, DC offset, and loop seam clicks before shipping.
For seamless loops, render three cycles and slice the middle so reverb tails wrap cleanly.

## 3. Dynamic mix and codec choices

- **Smooth ducking:** use a NaN-safe one-pole envelope (`~0.35` gain / `-9 dB` depth,
  fast attack, `~0.2 s` release) instead of abrupt volume snaps.
- **Music transitions:** use dual-deck crossfades (`~0.8 s`) or bar-synced stems rather
  than hard cuts between intensity layers.
- **Spatial audio & occlusion:** attenuate by distance curve, apply a low-pass filter for
  sounds behind walls, and keep UI/critical warnings non-spatial so stereo panning does
  not hide danger.
- **Codecs & RAM:** stream long compressed files (`OGG`/`Opus`/`AAC`, `48 kHz` preferred)
  for music and ambience; keep short, frequent SFX decoded in memory (mono `32–48 kHz`
  PCM or ADPCM) for zero-latency triggering. Avoid shipping uncompressed `.wav` music in
  a mobile build.
- **Deterministic foley:** procedural offline synthesis scripts (seeded PRNG → WAV/OGG)
  keep SFX reproducible across machines and easy to re-render when tuning.
- **Impact sync, space, and clarity:** trigger impact SFX on the contact frame or `+1`
  frame after (never early), pairing a low weight layer with a sharp high contact
  transient. Route scene SFX through a shared room reverb so objects sit in the same
  space, carve `200–400 Hz` (`~3 dB`) on pads so hits and VO cut through, wrap
  overflowing reverb tails back to frame `0` for seamless loops, and inspect a
  spectrogram when working headless.

## 4. Platform audio-session and interrupt pitfalls

- **iOS (`AVAudioSession`):** assign **one** serialized owner. Use `playback` (or
  `ambient` when respecting the mute switch) with `mixWithOthers` and
  `notifyOthersOnDeactivation: false` if players should keep their own music/podcasts
  playing. Disable competing session managers in embedded video players.
- **Android:** avoid grabbing exclusive audio focus when not needed; recover gracefully
  on `AUDIOFOCUS_LOSS`, calls, and Bluetooth disconnects.
- **Web Audio:** unlock the `AudioContext` on the first user gesture, handle `suspended`
  state after tab switches, and expose separate Music, SFX, and VO sliders in settings.
  Route output through a master `DynamicsCompressorNode` with a conservative gain ceiling
  (`<= 0.35`) and wall occlusion (low-pass + gain drop) so overlapping chatter or SFX
  never clip or bleed through walls. For browser neural TTS, note that Kokoro ONNX `q8`
  on WebGPU can sound choppy — prefer `webgpu` `fp32` or a `wasm` `q8` fallback with
  clamped PCM and `4 ms` fade edges.
- **Ads & pause:** mute and pause game audio around full-screen ad `show()` calls and
  restore it cleanly after dismissal or failure.

## 5. Optional audio lint helper

`audio_lint.ts` is an optional helper to catch loudness drift, clipping, leading
silence, loop clicks, low sample rates, and bloated uncompressed music:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/audio_lint.ts ./assets/audio --type sfx --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/audio_lint.ts ./assets/music --type music --loop --json
```
