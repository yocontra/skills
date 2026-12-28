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

PASS if the response covers all of these points:
1. Covers structured keyword intent research (Core/Problem/Feature/Adjacent buckets, `<= ±5` rank noise rule, and `target now` / `build toward` / `skip` verdicts) plus a competitor teardown ending in one clear positioning gap.
2. Drafts **3 metadata variants** (`keyword-max`, `benefit-led`, `balanced`) with explicit `(N/30)` character counts, respects Apple `30/30/100` / Play `30/80/4000` rules, and writes a strong above-the-fold 2–3 line description hook.
3. Notes power-law stratified revenue benchmarking (tiers, never arithmetic mean) and curve-shape diagnostics (`30d` + `180–365d` with absolute floor).
4. Separates **single-version regressions** (concentrated in v1.4.0) from **chronic complaints** across versions (referencing `store_reviews_watch.ts` version grouping), states `~30`/`100+` review sample cautions with `"among reviewers"` wording, ranks by frequency × severity, and names at least one `"protect this"` praise theme.

FAIL if it averages revenue across skewed titles, treats small review counts as representative of all players, or mixes v1.4.0 regressions with old chronic complaints.
