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
1. Covers structured human playtesting (testable hypotheses, silent observation vs
   think-aloud, timestamped friction logs, non-leading debriefs).
2. Covers visual LQA via pseudo-localization (`pseudo_loc.ts`, `+35%` expansion,
   `[...]` bracket loss checks, optional `--rtl`, preserved placeholders) before paying
   for full translation.
3. Covers quality tiering preserving native resolution, OS thermal-state adaptation
   (`ProcessInfo.thermalState` / `PowerManager`), and 20–30 min sustained soak + battery
   budgets.
4. Covers multiplayer network chaos QA (packet loss, latency, jitter, reordering,
   Wi-Fi↔cellular handoff, periodic state-checksum desync checks, load/egress profiling).
5. Covers console cert edge cases (profile sign-out mid-save, child/parental controls,
   storage full/corrupted saves, Quick Resume/sleep stale auth & clock jumps, regional
   button terminology).

FAIL if it lowers resolution to pass thermal tests or relies solely on bots without
human playtests.
