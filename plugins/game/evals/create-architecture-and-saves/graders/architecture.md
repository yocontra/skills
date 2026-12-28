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
1. Separates headless deterministic simulation/rules from rendering, input, and UI (UI
   emits intents; rules mutate state atomically) with explicit phase state machines.
2. Uses a fixed-timestep accumulator with clamped delta (`<= 0.1 s`), render
   interpolation, and a dev-only steppable clock stripped from production builds.
3. Scopes async loads and resource disposal cleanly across retries/reloads (listeners,
   timers, GPU textures/buffers, audio nodes, `AbortSignal`/generation counter).
4. Designs crash-safe A/B alternating local saves with `schemaVersion` migrations,
   invariant validation on decode, and QA write suppression.
5. Uses compact canonical cloud-save payloads with deterministic conflict-merge rules
   (max progress, union unlocks, server wins for paid entitlements).

FAIL if it mutates game economy directly from UI callbacks, ignores cloud-save conflicts,
or ties simulation physics directly to variable frame delta.
