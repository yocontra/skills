# Video Clips with ElevenLabs Flows

Uses `ELEVENLABS_API_KEY` and `${CLAUDE_PLUGIN_ROOT}/scripts/generate-video.ts` (relative from `references/`: `../../../scripts/generate-video.ts`).

## Plan and permission check

ElevenLabs Image & Video API (`POST /v1/flows/video`, polled at `GET /v1/flows/video/{id}` every 10 s until `completed` or `failed`, then downloads MP4 from `content_url`) requires an ElevenLabs **Pro plan or above** and an API key with the **Image & Video** permission.

Any `401`, `402` (`paid_plan_required`), or `403` response means the plan or key lacks Image & Video access: report the plan/permission requirement and stop rather than retrying. Failed generations are not charged.

## Command

```bash
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-video.ts" <output.mp4> <duration> "<prompt>" [--model <model>] [--aspect 16:9|9:16] [--resolution 720p|1080p|4K]
```

| Model | Allowed Duration | Notes |
|---|---|---|
| `veo-3.1-fast-generate-001` | `4`, `6`, `8` s | Google Veo 3.1 Fast (default) |
| `veo-3.1-generate-001` | `4`, `6`, `8` s | Google Veo 3.1, best quality |
| `bytedance-seedance-v2` | whole seconds, for example `5` | Needs model approval from ElevenLabs |
| `bytedance-seedance-v2-fast` | whole seconds, for example `5` | Needs model approval from ElevenLabs |

Veo accepts only discrete durations (`4`, `6`, or `8` seconds), `--aspect 16:9` (default) or `9:16` (vertical), and `--resolution 720p` (default), `1080p`, or `4K`. Audio is generated with the video by default.

```bash
S="${CLAUDE_PLUGIN_ROOT}/scripts"
bun run "$S/generate-video.ts" ./nature.mp4 8 "Fog rolling through a forest at dawn, cinematic" --model veo-3.1-generate-001
bun run "$S/generate-video.ts" ./social.mp4 8 "City neon reflections in rain, vertical camera tilt" --aspect 9:16
bun run "$S/generate-video.ts" ./product.mp4 4 "Sleek device rotating on dark background, studio lighting" --resolution 1080p
```

Video generation takes minutes; run the script with `run_in_background` and keep working on other assets meanwhile. Wait for completion and verify the MP4 on disk before reporting.
