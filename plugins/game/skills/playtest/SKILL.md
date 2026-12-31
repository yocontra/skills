---
name: playtest
description: Spawn autonomous AI agents to play a game build blind, stress edges, and return evidence-backed visual, bug, performance, sharp-edge, fun, and balance feedback. Use for blind playtesting, agent-driven QA runs, or structured playtest reports.
argument-hint: "[build, URL, device, or focus]"
effort: high
---

$ARGUMENTS

# Agent playtest

Spawn an autonomous AI agent to actually play the running build and return structured,
evidence-backed feedback — not a code review pretending to be a playtest.

[The bar](../../shared/bar.md) holds the fixed outcomes (native resolution, smooth frames,
mobile size, touch and foldables, and real evidence). Everything else here is guidance and
starting defaults — adapt harnesses, budgets, and focus areas to the game and use stronger
methods when available. Use `playtest` for autonomous blind AI Pass 1 → Pass 2 runs; use
[test](../test/SKILL.md) for the engineering QA suite (unit tests, bots, perf/size/native-res,
LQA, cert, and human playtests).

- For driving the game across Web, iOS, Android, Unreal, Unity, and Godot, see
  [agent playtest drivers](references/agent-playtest-drivers.md).
- For the standardized report template, scoring anchors, and severity table, see
  [playtest rubric and report](references/playtest-rubric-and-report.md).
- For automated unit tests, balance bots, pseudo-localization, and console cert, see
  [test](../test/SKILL.md). For deeper fixes after the report, route to
  [visuals](../visuals/SKILL.md) or [gameplay](../gameplay/SKILL.md).

## Two-pass agent protocol

Isolate the playtest agent from spoilers so first-time UX findings stay real.

### Pass 1: Blind first-time player

Give the spawned agent only the launch target (URL, build path, simulator, or device), the
control surface, and the report contract. Run mobile playtests directly over `adb`
(physical Android or emulator), iOS Simulator (`simctl` / `xc-mcp`), or **Xcode Device
Hub + `xcrun devicectl`** (actual hardware iPhone) whenever attached or available. Do not
pass source code paths, level data, design docs, hint sheets, or known-bug lists.

- Boot cold with a clean save profile and play through onboarding / `FTUE` until a full win,
  loss, or retry cycle completes (or a blocker stops progress).
- Capture full-size screenshots and short clips at first boot, title, onboarding beats, first
  action/decision, first failure/death, retry, and win/loss summary.
- Record raw timestamped confusion, mis-taps, dead air, missed telegraphs, and goal guesses
  before reading any file in the repo.
- Run one honest first-impression check: would you start a second run immediately without
  being asked?

### Pass 2: Deep stress, visual, and balance audit

After Pass 1 observations are locked (do not rewrite Pass 1 claims in hindsight), let the
agent probe edge cases and inspect targeted source files to diagnose causes:

- **Stress edges (mixed strategies):** keep mandatory core checks fixed (rapid inputs,
  pause/resume, audio mute/recover, window resize, phone rotation, foldable hinge
  transitions, background/foreground, offline/loss of focus, restart/retry spam, and
  save persistence across reload), then randomly sample `2–3` extra probes from a
  rotating edge-case pool (rapid double-tap during screen transitions, mid-save kill
  and reload, airplane-mode toggle, locale/`RTL` switch, audio ducking/interruption,
  low-memory background transitions). Promote any probe that catches a real bug into the
  mandatory suite.
- **Performance and rendering:** collect real frame-time data across the worst moment of
  play and run the bundled checks where applicable:
  - `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/frame_times.ts <capture> --fps 60`
  - `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/flicker.ts <frames_dir> --out <dir>`
  - `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/native_res_lint.ts <project>`
- **Source-backed diagnosis:** link reproducible findings to the suspected layer (`UI`,
  camera, input, physics, economy, shader, audio, or save) and name concrete numeric tuning
  levers instead of vague suggestions.

## Five required feedback pillars

Every playtest agent report covers all five pillars. Mark unverified items explicitly rather
than guessing.

1. **Visual feedback ("does it look great?"):** first-impression aesthetic read, lighting,
   materials, and figure-ground readability; camera framing and sightlines; `HUD`/`UI`
   hierarchy, typography, and touch ergonomics; animation and `VFX` polish (contact,
   anticipation, popping, flicker); full-size native-`DPI` screenshot evidence at target
   phone, desktop, or TV scale.
2. **Bug reports and performance feedback:** numbered repro steps, severity (`P0`–`P3`),
   console/runtime/crash logs, soft-locks, save/pause/resume/audio/resize/rotation/foldable
   edge cases, and measured `FPS`, `p95`, `p99`, hitch counts, and render-target vs display
   resolution from `frame_times.ts`, `flicker.ts`, and `native_res_lint.ts`.
3. **Sharp edges:** `UX` friction, `FTUE` confusion, missing `affordances` or state feedback,
   touch reach and deadzones, awkward screen transitions, slow retry loops, and accidental
   taps.
4. **Gameplay feedback ("is it fun?"):** core-loop pull, tactile feel and juice (`hitstop`,
   anticipation, screen shake, audio/haptic sync), meaningful decisions vs dominant
   autopilot, goal clarity without hints, pacing and dead air, and "one more run" urge.
   Keep **measured facts** separate from **taste judgments**.
5. **Difficulty and balance feedback:** opening curve, difficulty spikes or walls, unfair
   deaths or unreadable telegraphs, economy and reward pacing, dominant strategies, and
   concrete numeric tuning levers (for example, telegraph ms, damage ratio, cooldown, spawn
   rate, or reward curve).

## Spawning multiple agents and cost

Run a single two-pass agent for routine builds. Fan out only when covering distinct
viewports, platforms, or player personas (for example, mobile touch vs desktop controller,
or newcomer vs genre veteran).

- **Briefing rule:** Pass 1 agents start fresh with no codebase context. Keep the parent
  session holding the repo diagnosis until Pass 1 reports back.
- **Model knob:** default to your primary model for visual critique and fun/balance judgment
  (vision quality matters). Use a lighter/faster model only for scripted stress or soak
  drivers that return logs and `frame_times.ts` captures, and state the cost tradeoff when
  spawning a multi-agent matrix.

## Hygiene and handoff

- Save screenshots, short clips, logs, and captures inside a single timestamped report folder.
- Stop every dev server, emulator, simulator, or bot process you started, and delete test
  saves and temporary captures you do not cite in the report.
- Never claim subjective human perception — speaker/headphone audio mix feel, in-hand
  haptic motor feel, physical grip strain, or fresh-human emotional fun — unless
  observed by a human. Automate real-device runs, logs, frame pacing, and thermal
  telemetry via `adb`, iOS Simulator, and **Xcode Device Hub + `xcrun devicectl`**
  first, and list only subjective perception or unattached target hardware under
  **Untested / Needs Human Ears & Hands**.
- Return the completed report following
  [playtest rubric and report](references/playtest-rubric-and-report.md): executive verdict,
  5-axis `1–10` scorecard, findings table, top-5 fixes, and untested gaps.

## Next step

Fix `P0`/`P1` findings (route visual/material issues to [visuals](../visuals/SKILL.md)
and feel/balance issues to [gameplay](../gameplay/SKILL.md)), re-run targeted checks in
[test](../test/SKILL.md), then move to [publish](../publish/SKILL.md).
