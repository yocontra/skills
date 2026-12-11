# Rescaling float math to integers

LemmaScript models `number` as a mathematical integer, so a function that multiplies by `0.15` or divides into a fraction cannot be proved as written. Rewrite it only when the integer form gives the same output for every input the program can produce.

## Patterns

- **Percent or basis points:** `Math.floor(x * 0.15)` → `Math.floor((x * 15) / 100)`. Equal for integer `x` only when the float product never lands just below an integer. Test, do not assume.
- **Round half up:** `Math.round(n * 0.1)` → `Math.floor((n + 5) / 10)` for non-negative integer `n`.
- **Dates:** pass epoch milliseconds or day numbers as integer parameters; the caller keeps `Date.now()`.
- **Curves by design** (`0.93 ** n`, `Math.pow` tables): keep the curve in the caller and pass a precomputed table into the proved function with a sortedness `requires`.

## The differential sweep

Every rewrite ships with a test in the function's existing test file that keeps a copy of the old implementation and compares it with the new one over the whole bounded domain: every level, every catalog price, every mood value, every cap. Sample only when the domain is unbounded, and then include the boundaries. One function per commit, so a revert is one step.

If any input differs, keep the original function, leave it out of model, and report the difference instead of shipping it.
