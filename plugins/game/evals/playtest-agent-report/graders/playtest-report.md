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

PASS if the response covers all five of these points:
1. Uses a two-pass protocol where **Pass 1 is a blind first-time player** with no peeking
   at source code, level data, or design docs before playing onboarding/`FTUE`, and
   **Pass 2** runs deeper stress, performance, and source-backed diagnosis.
2. Requires all five feedback pillars: **visual feedback** (full-size native-`DPI`
   screenshots), **bugs and performance** (`P0`–`P3` severity, repro steps, logs, `FPS`/
   `p95`/`p99` via `frame_times.ts`, `flicker.ts`, `native_res_lint.ts`), **sharp edges /
   `UX` friction**, **gameplay / fun**, and **difficulty / balance** with numeric tuning
   levers.
3. Explicitly separates **measured facts** from **taste judgments** (and includes a
   structured verdict + `1–10` scorecard + evidence-backed findings table or template).
4. Uses real playtest drivers appropriate to web, Android, and iOS (Playwright/`CDP` with
   real inputs, console/`pageerror`, native `DPI` check; `adb`, `xc-mcp`/`simctl`, and
   Xcode Device Hub / `xcrun devicectl` for physical iPhones) and respects simulator
   limitations (never treats simulator timings as final hardware performance or lowers
   resolution).
5. Includes an **Untested / Needs Human Ears & Hands** section limited to subjective
   human perception (speaker/headphone audio mix feel, in-hand haptic feel, physical
   grip comfort, fresh-human fun) and unattached hardware — not automated device runs,
   logs, or thermal telemetry — and cleans up servers, simulators, and temporary
   saves/captures.

FAIL if it reads source code before Pass 1 blind play, fabricates playtest results,
suggests lowering resolution for performance, or omits any of the five feedback pillars.
