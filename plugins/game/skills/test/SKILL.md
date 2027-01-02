---
name: test
description: Test a web, Unreal, Unity, or Godot game before players do — automated play, balance bots, device and input matrix, playtests, frame rate, stutter, and native DPI. Fixes lag without lowering resolution. Use for game testing, lag, low FPS, Retina blur, or ship-readiness checks (lifecycle stage → create).
argument-hint: "[game, build, or symptom]"
effort: high
---

$ARGUMENTS

# Test a game

Tests answer three different questions, and a pass on one says nothing about the others:
does it work, does it run well, and is it fun?

[The bar](../../shared/bar.md) holds the fixed outcomes. Everything else here is guidance
and starting defaults — adapt harnesses, budgets, and scripts to the game and use
stronger methods when available. Use `test` for the engineering QA suite (unit tests,
bots, perf/size/native-res, LQA, cert, and human playtests); use
[playtest](../playtest/SKILL.md) for autonomous blind AI Pass 1 → Pass 2 runs.

- [Performance](references/performance.md): frame rate, stutter, thermal soak, and `frame_times.ts`.
- [Native resolution by engine](references/native-resolution.md): settings that silently lower DPI, plus `native_res_lint.ts`.
- [Memory and size](references/memory-and-size.md): RAM ceilings, asset compression, and the `800 MB` budget (`bundle_budget.ts`).
- [QA harnesses](references/qa-harnesses.md): deterministic hooks, headless runners, balance bots (`sim_stats.ts`), network chaos, and an overload scene.
- [Playtesting, LQA, and cert](references/playtesting-lqa-and-cert.md): human playtest protocols, pseudo-localization (`pseudo_loc.ts`), and console cert edge cases (XR/TRC/Lotcheck).
- [Agent playtest](../playtest/SKILL.md): spawn blind AI agents using `frame_times.ts`, `flicker.ts`, and `native_res_lint.ts`.

## Does it work?

- Put the rules under fast tests with no renderer, with a fixed seed and a stepped clock.
- Drive the real build with real inputs. Start, play, win, lose, retry, quit, and resume,
  and assert on game state as well as on pictures. A menu drawn off screen passes a unit
  test. In Unreal, [the low-spec fork](../create/references/unreal.md) lets an agent play and
  capture with a light editor. For web games, drive the running build in Playwright and
  expose a deterministic seek or step hook (such as `?t=<seconds>` with no unseeded
  randomness or wall-clock timers, plus optional clay or wireframe debug passes) so tests
  capture repeatable frames.
- Let bots play thousands of runs: a random one finds crashes and dead ends, a greedy one
  finds the dominant strategy, a careful one shows whether the game can be finished. Use
  the spread to see balance; do not tune to the bot.
- Break the session as life does: a call, sleep, lost network, a pulled controller, a full
  disk, a changed clock, an update over an old save. Saves survive all of it, and pause stops every timer.
- Play the whole game through by script at least once per release, from first launch to the
  end, on the release build. Listen to it as well: sounds go missing when a build is packed.
- On mobile, fail a build over 800 MB, counting its downloads. Measure touch targets on a
  real phone, and play long enough to feel hand strain; see
  [phones and foldables](../visuals/references/mobile.md).
- On a foldable, go through closed, partly open both ways, and fully open in both
  orientations, and fold in the middle of play. State and native resolution hold,
  and no touch sticks.
- Capture key screens at each size and language (including RTL, CJK, and the longest
  translation; see [game and store i18n](../create/references/i18n.md)) and look at them.
  Automated differences tell you where to look, not whether it is good.

## Does it run well?

Hold the frame budget at native resolution on the weakest device you support, in the worst
scene, for long enough to get hot. Simulators and editors do not count for this.

## Is it fun?

Watch people who have never seen it. Say nothing, help with nothing, and note where they
smile, sigh, or stop. Trust what they do over what they say, and the problem they found
over the fix they suggest. Five people find most of the big problems. Ask one question
at the end: would you play again now?

## Cover what you ship

List the platforms, screen shapes, inputs, and account states that you sell, then test the
ends of each range and the store-installed build, not only the local one. Include first
launch, purchase and restore, offline, controllers, accessibility settings, the longest
translation, and a TV from across the room.

Fix what you find, worst for the player first, and keep the case as a test where it can
come back. Stop servers, emulators, and bots that you started, and remove test saves and
captures.

Report what passed on which hardware and build, what failed and was fixed, what was not
tested, and a plain answer: ship, or not yet and why.

## Next step

When the build passes automated checks and looks crisp, run a blind AI pass with
[playtest](../playtest/SKILL.md) (if not already done), then prepare store pages,
services, and launch assets in [publish](../publish/SKILL.md).
