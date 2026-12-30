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

PASS if the response routes primarily to `test` (not `playtest` alone) and covers:
1. Headless `random` / `greedy` / `careful` balance bots summarized via `sim_stats.ts`.
2. Package budget enforcement (`800 MB` mobile ceiling incl. downloads) via
   `bundle_budget.ts`.
3. Static native-resolution check via `native_res_lint.ts` (plus confirming live backing
   store size on real hardware).
4. Pseudo-localization LQA via `pseudo_loc.ts` and `20–30 min` real-device thermal soak
   testing (plus runtime thermal-state tiering without lowering resolution).

FAIL if it treats blind AI `playtest` as a replacement for automated CI engineering
checks or suggests lowering display resolution for thermal control.
