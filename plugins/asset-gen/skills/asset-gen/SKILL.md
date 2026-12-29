---
name: asset-gen
effort: medium
description: Generate raster images, app icons, and transparent sprites (Gemini), traced themeable SVG icons (potrace/svgo), sound effects and music (ElevenLabs), video clips (ElevenLabs Flows Veo/Seedance), and quad GLB 3D models (Meshy AI). Use when a task needs a new image, icon, sound, video, or 3D asset file.
argument-hint: "[asset description or output path]"
allowed-tools: Bash, Read, Write, Edit, Skill, mcp__meshy-ai__get_balance, mcp__meshy-ai__create_text_to_3d_task, mcp__meshy-ai__retrieve_text_to_3d_task, mcp__meshy-ai__create_remesh_task, mcp__meshy-ai__retrieve_remesh_task, mcp__meshy-ai__create_image_to_3d_task, mcp__meshy-ai__retrieve_image_to_3d_task
---

$ARGUMENTS

# Asset Generation

Turn a request into finished asset files on disk, then report what was made. When a request spans types (a tap sound and background music, an icon plus a splash screen), follow each matching reference.

## First-use setup

Run once per session before generating. Keys come from environment variables only — never write a key into a file, command line, or output, and never ask the user to paste one into chat. Check presence without printing values, naming the variables the request needs:

```bash
for k in GOOGLE_API_KEY ELEVENLABS_API_KEY MESHY_API_KEY; do
  printenv "$k" >/dev/null && echo "$k set" || echo "$k missing"; done
```

| Asset | Variable | Notes |
|---|---|---|
| Raster image, transparent sprite, SVG | `GOOGLE_API_KEY` | Needs ImageMagick (`magick`); SVG also needs `potrace` and `svgo` |
| Sound effect, music, video | `ELEVENLABS_API_KEY` | Video needs a Pro plan or above + key Image & Video permission |
| 3D model (GLB) | `MESHY_API_KEY` | Or `meshy-ai` MCP tools when available |

If a required key is missing, skip that asset, finish any others that have keys, and report which variable to export (in the shell profile or project env file) along with the exact command that will run once it is set.

Bun is required (`brew install oven-sh/bun/bun`); trimming audio below 0.5 s also needs `ffmpeg` (`brew install ffmpeg`). The generators are Bun scripts in `${CLAUDE_PLUGIN_ROOT}/scripts/` (relative from this skill: `../../scripts/`). Install dependencies (`@google/genai`, `sharp`) once:

```bash
[ -d "${CLAUDE_PLUGIN_ROOT}/node_modules" ] || bun install --cwd "${CLAUDE_PLUGIN_ROOT}"
```

## Asset routing

| Request | Reference | Generator / Tool |
|---|---|---|
| Raster image, photo, illustration, app icon, favicon, splash, transparent sprite | [references/image-svg.md](references/image-svg.md) | `generate-image.ts` + `magick` |
| Vector icon, logo, glyph, CSS-themeable SVG | [references/image-svg.md](references/image-svg.md) | `generate-image.ts` → `magick` → `potrace` → `svgo` |
| Sound effect, UI tap/click, chime, ambient SFX (0.5–30 s) | [references/audio.md](references/audio.md) | `generate-sound-effect.ts` (+ `ffmpeg` if < 0.5 s) |
| Music, soundtrack, loop, jingle (3–600 s) | [references/audio.md](references/audio.md) | `generate-music.ts` |
| Video clip, intro, product shot, b-roll | [references/video.md](references/video.md) | `generate-video.ts` (run in background) |
| 3D model, prop, character (GLB) | [references/3d-model.md](references/3d-model.md) | `meshy-ai` MCP tools or Meshy REST API (background) |

## Workflow

1. **Classify and batch.** Identify every asset type in the request and read the matching reference file(s) before generating. For sets of one type (an icon set, a sound pack), run generators in parallel Bash calls and keep the set cohesive with shared style words and palette in every prompt.
2. **Pick defaults and state them.** Write outputs to the path the user named, else `./assets/<kebab-name>.<ext>` in the current project. Pick the preset or duration that fits the use (app icon → `icon`, UI tap → 0.5 s, background music → 120 s) and list these choices under "Assumptions" in the report.
3. **Write specific prompts.** Name subject, style, mood, colors, and exclusions per the reference's prompt rules.
4. **Keep temp files out of the project.** Intermediate files (raw green-screen renders, raw bitmaps, raw traces, Meshy pipeline scripts) go in a `mktemp -d` directory, never the project. Write only the finished asset into the project, then remove the temp directory (`rm -rf "$T"`) before reporting.
5. **Run, inspect, and retry.** Inspect outputs per the reference's checks (read raster images back to check framing/edges; check dimensions and alpha channels). Regenerate with a revised prompt when output clearly misses the request, up to two retries per asset. Run long jobs (video, Meshy pipelines) with `run_in_background` while other assets proceed, and wait for completion, verify the file on disk, and check exit status before finishing.
6. **Report.** List each output file path, dimensions or duration, final prompt, post-processing applied, assumptions, and metered spend (Meshy credits).
