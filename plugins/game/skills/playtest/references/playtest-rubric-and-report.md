# Playtest rubric and report contract

Return every autonomous agent playtest report in this structure so the parent agent or
developer can compare builds objectively and act on the worst player-facing issues first.

Do not inflate scores. A working prototype with placeholder art is not an `8/10` on Visual
Craft, and a game that merely avoids crashes is not a `9/10` on Fun & Core Loop.

## Contents

- [1. Severity definitions](#1-severity-definitions)
- [2. Scorecard anchors (`1–10`)](#2-scorecard-anchors-110)
- [3. Measured facts vs taste judgments](#3-measured-facts-vs-taste-judgments)
- [4. Standardized report template](#4-standardized-report-template)

## 1. Severity definitions

| Severity | Meaning | Example |
|---|---|---|
| `P0` | Blocker / unplayable | Crash on boot, hard soft-lock, corrupted/lost save, impossible-to-finish tutorial, black screen |
| `P1` | Severe ship defect | Major visual break, broken retry/pause, severe frame hitch/below-native resolution, unfair unreadable death loop, broken mobile touch target |
| `P2` | Meaningful friction | Confusing `FTUE` step, awkward transition, clipping text, unformatted raw numbers, noticeable minor stutter, economy spike, weak telegraph or feedback |
| `P3` | Polish / nice-to-have | Minor animation pop, small spacing tweak, secondary flavor polish, minor tuning tweak |

## 2. Scorecard anchors (`1–10`)

Every score requires at least one concrete citation (screenshot, clip timestamp, log line,
or script output). Write `N/A` if an axis could not be tested on the available target.

| Axis | `1–2` (Broken) | `3–4` (Rough) | `5–6` (Functional) | `7–8` (Strong) | `9–10` (Benchmark) |
|---|---|---|---|---|---|
| **Visual Craft** | Broken layout, black frames, unreadable contrast | Placeholder look, harsh lighting, muddled silhouettes | Coherent and readable; some flat materials or uneven `UI` | Intentional art direction, crisp lighting, polished `HUD`/`VFX`, native `DPI` | Memorable craft at shipped scale; every frame looks store-ready |
| **Bugs & Performance** | `P0` crashes/soft-locks or severe stutter | Frequent `P1` defects, console errors, or missed frame budget | Playable start-to-end; minor hitches or edge-case leaks | Zero `P0`/`P1`, clean logs, steady `p99` at native resolution on target | Verified clean across stress matrix, lifecycle edges, and hardware |
| **Sharp Edges / UX** | Player stuck or lost on screen 1 | Frequent mis-taps, slow retry, unclear controls | Clear enough to learn with minor friction; retry works cleanly | Intuitive `FTUE` with zero hints, crisp `affordances`, fast retry | Frictionless flow; every interaction feels inevitable and responsive |
| **Fun & Core Loop** | Aimless, dead, or frustrating | Thin loop, weak feel, repetitive autopilot | Clear goal and mild pull; serviceable pacing and juice | Strong decisions, snappy feedback/juice, genuine "one more run" urge | Hard to put down; rewarding mastery curve and distinct identity |
| **Difficulty & Balance** | Unwinnable or trivial spam | Harsh un-telegraphed walls or broken economy | Fair opening, occasional spikes or dominant tactic | Smooth curve, readable telegraphs, viable trade-offs, crisp pacing | Tightly tuned risk/reward across skill levels with zero cheap deaths |

## 3. Measured facts vs taste judgments

Keep objective data apart from subjective critique in every section:

- **Measured facts (evidence required):** `FPS`/`p50`/`p95`/`p99`, hitch count, canvas vs
  display pixels, console error count, crash logs, retry latency in seconds, touch target
  dimensions (`pt`/`dp`), telegraph lead time (`ms`), win/loss counts, `flicker.ts` hits,
  `native_res_lint.ts` findings.
- **Taste judgments (labeled explicitly):** aesthetic appeal, atmosphere, "juice"
  satisfaction, pacing feel, "one more run" pull, emotional impact, and subjective tuning
  preferences. State the basis (for example, *"Based on Pass 1 blind play across 3 runs"*).

## 4. Standardized report template

```markdown
# Playtest Report — <Game / Build>

- **Date / Run ID:** <YYYY-MM-DD / run-id>
- **Build & Platform:** <version/commit, engine, OS, device/viewport, DPR, renderer>
- **Driver:** <Playwright / Device Hub + devicectl / Xcode MCP / xc-mcp / adb / -AgentEditor / Unity MCP / Godot MCP>
- **Run Mode:** <Real Hardware (adb / Device Hub) | Simulator/Emulator | Software renderer (timings non-binding)>
- **Passes Completed:** Pass 1 (Blind, clean save) / Pass 2 (Stress, perf, source audit)
- **Evidence Folder:** `<path/to/playtest-dir/>`

## Executive Verdict: <Ship | Fix Before Ship | Rework Loop>

<One honest paragraph covering what happened in Pass 1 blind play, the single strongest
quality, the single biggest player-facing defect, and whether measured evidence supports
shipping.>

## 5-Axis Scorecard

| Axis | Score (`1–10`) | Key Evidence | Summary |
|---|---|---|---|
| Visual Craft | X/10 | `pass1/03-gameplay.png`, `pass2/flicker/` | ... |
| Bugs & Performance | X/10 | `logs/console.log`, `frames.json`, `native_res_lint` | ... |
| Sharp Edges / UX | X/10 | `pass1/02-ftue.png`, retry time `X.Xs` | ... |
| Fun & Core Loop | X/10 | Pass 1 run notes (taste vs measured) | ... |
| Difficulty & Balance | X/10 | 3–5 run log, death causes, tuning levers | ... |

## Pass 1: Blind First-Time Player Log (Locked Before Code Inspection)

- **First-boot impression (0–10 s):** ...
- **What I guessed the goal and controls were (without hints):** ...
- **Confusion / hesitation timestamps:** ...
- **First failure and retry feel (measured retry duration):** ...
- **Would I play one more run immediately?:** <Yes / Maybe / No — why>

## Findings Table

| ID | Severity | Pillar | Repro / Timestamp | Evidence Path | Suspected Layer | Fix Direction |
|---|---|---|---|---|---|---|
| PT-01 | `P1` | Bugs & Perf | Steps 1..N (`t=00:42`) | `pass2/frames.json` | Renderer / shader | ... |
| PT-02 | `P2` | Sharp Edges | Steps 1..N (`t=00:14`) | `pass1/02-ftue.png` | `HUD` / input | ... |

## Pillar Notes (Measured Facts vs Taste Judgments)

### 1. Visual feedback
- **Measured:** ...
- **Taste:** ...

### 2. Bugs & performance
- **Measured:** `FPS` avg/min, `p95`, `p99`, hitches, native-res check, `flicker.ts`, console/crash count.
- **Lifecycle/edge checks:** pause/resume, resize/rotation/foldable, reload/save, audio state.

### 3. Sharp edges
- **Measured:** ...
- **Taste:** ...

### 4. Gameplay ("is it fun?")
- **Measured:** decision frequency, dominant action observed, dead-air gaps (`s`).
- **Taste:** loop pull, juice/feel, "one more run" urge.

### 5. Difficulty & balance
- **Measured:** run outcomes, death causes, telegraph window (`ms`), economy/reward gaps.
- **Tuning levers:** `<param>: <current> -> <proposed> (<expected effect>)`

## Top-5 Prioritized Fixes (Worst for the Player First)

1. **[PT-XX] (`PX`)** — <one-line fix + expected player impact>
2. ...
3. ...
4. ...
5. ...

## Untested / Needs Human Ears & Hands

- <Speaker/headphone audio mix feel in packed build>
- <In-hand haptic motor feel and physical grip comfort>
- <Unattached target device classes, store purchase/restore, live ads, or online chaos>
- <Fresh-human emotional response and blind UX feel from 5 testers>

## Cleanup

- Servers / emulators / simulators / bots stopped: <yes / none started>
- Temp saves / non-cited captures removed: <yes / path kept>
```
