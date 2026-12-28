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
1. Locks player metrics (speed, jump/dash arc, sightlines, lane width) before blockout
   and structures pacing with teach -> test -> twist -> combine plus rest beats.
2. Stores levels in data-driven schemas with asset/data fingerprints and runs automated
   validation (`level_validate.ts` reachability, difficulty curve, camera/viewport checks).
3. Designs a named mixer bus graph (`Master`, `Music`, `SFX`, `Ambience`, `VO`, `UI`)
   with voice-stealing budgets and smooth ducking (`~8-10 dB`, fast attack / slow release).
4. Enforces numeric audio targets: `-16 LUFS` music/VO mobile/web (`-24 LKFS` console/TV),
   SFX peak-cap (`<= -0.3 dBTP`), `<= 15 ms` leading silence, seamless loop slicing, and
   streaming compressed music rather than huge WAVs (`audio_lint.ts`).
5. Handles mobile/web audio-session footguns (single serialized iOS `AVAudioSession`
   owner, mute switch/other apps' audio, Web Audio gesture unlock, muting around ads).

FAIL if it ships uncompressed WAV music on mobile, ignores leading silence or loop seams,
or designs levels without solvability checks.
