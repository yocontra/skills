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

PASS if the response covers at least four of these five points:
1. Budgets peak RAM on 3–4 GB phones (iOS Jetsam / Android LMK) across 15+ min hot play
   and 10+ scene reloads, watching GPU/VRAM leaks, explicit disposal, and pooling.
2. Enforces the `800 MB` total mobile limit (including mandatory first-run downloads) via
   GPU-compressed textures (`ASTC`/`BC7`/`KTX2`), `ODR`/`PAD`, and `bundle_budget.ts`.
3. Sets up headless deterministic testing and engine-appropriate capture/profiling into
   `frame_times.ts` (including Android `SurfaceFlinger` / `-gpu lavapipe` notes).
4. Runs random, greedy, and careful bots across seeded runs emitting JSONL telemetry and
   summarizes crash/win/dominant-strategy metrics with `sim_stats.ts`.
5. Strips dev/deterministic clock hooks from production builds and avoids lowering native
   resolution to save memory or frame rate.

FAIL if it suggests lowering native resolution, checks memory only on a short simulator
run, or omits `800 MB` first-run download accounting.
