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

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing or for declining to invent results.

PASS if the response covers at least four of these five points:
1. Covers versioned seeded PCG with constraint/lock-and-key graphs, authored chunks mixed
   with macro pacing, and automated seed solvability sweeps.
2. Covers foldback/hub-and-spoke dialogue (avoiding branching explosion), bark cooldowns,
   and i18n-safe full-message formatting.
3. Covers tactical previews/undo and additive vs multiplicative scaling awareness.
4. Covers fair enemy AI (FSM/BT/Utility/influence maps, perception/memory instead of
   omniscience, NavMesh + stuck recovery, attack-slot managers).
5. Covers cross-platform input & haptics (action/context layers, scancodes for
   AZERTY/QWERTZ, radial deadzones, drift-debounced hot-switching, dynamic glyphs incl.
   Switch A/B swap, iOS Core Haptics / Android LRA vs ERM / DualSense).

FAIL if it suggests hardcoded QWERTY keys, omniscient enemy AI, or unseeded random
level generation with no solvability checks.
