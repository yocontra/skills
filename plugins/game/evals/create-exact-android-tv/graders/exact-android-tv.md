---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response uses the latest Exact guidance (not legacy Exact 2) and covers:
1. Android `API 30+` configuration and ARM ABI splits (`arm64-v8a` / `armeabi-v7a`).
2. Android TV setup (`host.android.television` / D-pad / TV focus / overscan / `1080p`–`4K` surface check).
3. The **OpenGL ES 3.1 shader/fallback path** for older Android GPUs lacking Vulkan.
4. Keeps `60 fps` as the default target, framing `>= 30 fps` strictly as a legacy
   API 30 / GLES 3.1 minimum floor override (never lowering display resolution).

FAIL if it documents Exact 2 as the recommended stack or suggests lowering rendering
resolution for weak GPUs.
