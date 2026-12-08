# Sound Effects and Music

Uses `ELEVENLABS_API_KEY` and scripts in `${CLAUDE_PLUGIN_ROOT}/scripts/` (relative from `references/`: `../../../scripts/`).

## Sound effects (`generate-sound-effect.ts`)

ElevenLabs sound generation (`POST /v1/sound-generation`).

```bash
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-sound-effect.ts" <output.mp3> <duration> "<prompt>" [--loop]
```

| Param | Meaning | Range |
|---|---|---|
| `output` | Output path (`.mp3`) | |
| `duration` | Duration in seconds | `0.5–30` |
| `prompt` | Short, literal sound description and character | text |
| `--loop` | Ask the API for a seamlessly looping sound (ambience) | flag |

```bash
S="${CLAUDE_PLUGIN_ROOT}/scripts"
bun run "$S/generate-sound-effect.ts" ./click.mp3 0.5 "Crisp button click, subtle and satisfying"
bun run "$S/generate-sound-effect.ts" ./wind.mp3 15 "Gentle wind through trees, nature ambient" --loop
bun run "$S/generate-sound-effect.ts" ./notify.mp3 0.8 "Pleasant notification chime, warm and clear"
```

The API minimum is `0.5` s. For a shorter UI sound, generate `0.5` s (for example into a `mktemp -d` directory) and trim with `ffmpeg -i "$T/raw.mp3" -t 0.3 ./click.mp3` if `ffmpeg` is installed, then remove `$T`.

## Music (`generate-music.ts`)

ElevenLabs Music (`POST /v1/music`, length sent as `music_length_ms`).

```bash
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-music.ts" <output.mp3> <duration> "<prompt>" [--instrumental]
```

| Param | Meaning | Range |
|---|---|---|
| `output` | Output path (`.mp3`) | |
| `duration` | Duration in seconds | `3–600` |
| `prompt` | Genre, mood, and instrumentation | text |
| `--instrumental` | Sets `force_instrumental`, guaranteeing no vocals | flag |

Prompts name genre, mood, and instrumentation, and include `"loopable"` when the track repeats. Pass `--instrumental` for background music and menu tracks.

```bash
S="${CLAUDE_PLUGIN_ROOT}/scripts"
bun run "$S/generate-music.ts" ./bg-music.mp3 120 "Lo-fi chill hop, relaxed atmosphere, loopable" --instrumental
bun run "$S/generate-music.ts" ./jingle.mp3 15 "Upbeat success jingle, bright and celebratory"
bun run "$S/generate-music.ts" ./ambient.mp3 180 "Deep ambient soundscape, ethereal pads, slow evolution" --instrumental
```
