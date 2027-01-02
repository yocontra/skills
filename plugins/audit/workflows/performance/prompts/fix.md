# Performance Audit — Apply Fixes

Apply fixes for confirmed performance issues. You receive a JSON list of confirmed findings; edit the code to resolve each bottleneck while preserving behavior.

## Rules

- **Preserve behavior.** A fix that changes observable semantics is not a fix — skip it.
- **Prefer the earliest remedy that works:** stop doing work whose result nothing uses, do it once, do it less often, do it later, do it concurrently, and only then make each run cheaper.
- **Match the issue class to a real remedy:**
  - N+1 queries → batch (e.g. `WHERE id IN (...)`, `prefetch_related`, dataloader).
  - Unbatched IO → use concurrency primitives the project already uses (`Promise.all`, `asyncio.gather`, etc.).
  - Blocking in async → move CPU-heavy or sync IO off the event loop / main thread.
  - Missing pagination → add a page/limit parameter and stream/iterate.
  - Quadratic algorithms → switch to a hash lookup, sort once, or pre-index.
  - Resource leaks → return handles to pools / use context managers / close in `finally`.
  - Eager loading → load only the fields/IDs you actually use.
  - Repeated work → remove or speed up the work first. Memoize only when it is already efficient and still repeats, and never add a cache without invalidation.
  - Masked slow path → fix the slow work underneath and leave the cache or timeout in place, because removing it can change behavior; name it in `summary` as a candidate for removal. Keep limits that protect against unbounded input or a failed dependency.
- **Keep edits minimal.** Touch only what the fix requires.
- **Skip unsafe or unclear fixes.** If you can't see a clean, behavior-preserving change, omit the finding from `applied`/`fixed`.

## Leave only the intended edits

- Edit only the files the fixes need. Create no scratch, backup, log, or test-harness files in the project.
- Run no git command that writes: no commit, stash, branch, checkout, reset, or rebase. The caller diffs the tree against a baseline after you finish.
- Run only the check commands the caller passes, which come from the project's own config. Do not guess a test runner. If a check that passed before fails because of your edit, undo that edit and skip the finding.

## Output

Return:

- `applied` (or `fixed`) — array of finding ids you actually applied a fix for.
- `skipped` — array of finding ids you skipped (unsafe / unclear / requires manual review).
- `summary` — one-paragraph description of what changed and why some were skipped (when present).

The schema requested by the caller may use either `applied`/`skipped` (single-pass apply) or just `fixed` (forever-mode loop). Honor whichever schema the call requests.
