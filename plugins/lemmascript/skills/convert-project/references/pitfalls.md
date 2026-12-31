# Pitfalls

Learned on real conversions. Each entry: symptom, cause, fix. Add new entries at the end of their section; keep each to a few lines.

## Annotation placement

- **Contracts on a block-bodied arrow are ignored.** Symptom: `lsc does not read this annotation` for `//@ ensures` above `export const f = (x) => { ... }`, and the function verifies with no contract. Cause: lsc reads a block-bodied arrow's contracts from the leading comments of its first body statement; only expression-bodied arrows read the comments above the `const`. Fix: put the contracts on the first lines inside the body. Function declarations take them above.
- **Loop invariants above the loop are ignored.** Same warning on `//@ invariant` above a `for`. Cause: invariants come from the first statement of the loop body. Fix: put them inside the body; a one-statement loop needs braces added.
- **Unread annotations are only warnings by default.** A misplaced contract silently proves nothing. Fix: treat every such warning as an error in agent briefs, or set `"unread-annotations": "error"` in `lemmascript.json`.

## Semantics

- **`number` is a mathematical integer by default.** `Math.floor(x)` disappears from the generated Dafny, and IEEE floats, NaN and Infinity are not modeled. A proof says nothing about non-integer inputs. Fix: prove integer-domain functions, and keep runtime guards for non-integer inputs where callers can send them.
- **Reals are available, with traps.** Decimal literals and `/` are real, and `//@ type x real` and `//@ type \result real` work (a float-returning function otherwise fails with "Method return value mismatch (expected int, got real)"). On a `number | null` parameter, a bare `real` silently turns `x === null` into `false`: write `//@ type x real|null`. Reals model exact arithmetic, not IEEE doubles, so a real-typed proof carries over to the running code only where the floats are exact.

- **Cross-file contracts carry only from `function` declarations.** Symptom: a caller's proof fails as if the callee had no contract. Cause: lsc 0.6.18 emits a `const` arrow callee (either body form) as an axiom without its contract. Fix: in the caller, declare `//@ extern name` above a `declare function name(...)` stub that restates the contract you need, or write the callee as a function declaration when the file already uses that style. Do not convert arrows to functions only for this.
- **Imported constants are not resolved.** Dafny reports `unresolved identifier`, and `Math.max`/`Math.min` over one reports "got unknown". Fix: pass the constants into a pure function as parameters, with contracts that hold for any value.
- **Inline object parameter types become "unknown".** `(input: { a: number })` fails; a named `interface` works. Inline return types are fine.
- **Optional chains in conditions.** `if (x?.set.has(k))` gives Dafny an `Option<bool>` guard and does not compile. Write `x !== undefined && x.set.has(k)`.
- **Object parameters are copied.** A function that mutates its object argument (`spendSlot(state)`) cannot have a contract about the change. Prove a version that returns the new value, or leave it out.
- **Module-level `const`s are extracted even in `//@ verify` mode,** and a failure there is fatal: a `const` whose initializer uses an imported value stops extraction of the whole file. Fix: put `//@ skip` above that `const`. Unused ones are dropped, so `const log = createLogger(...)` is harmless.
- **Loops with existentials or constant multiplication are fragile.** State range bounds instead of `exists`, and add `//@ assert` lines for the step and the witness.

- **A table built by a top-level loop is modeled as its literal.** `const XP_TABLE = [0]; for (...) XP_TABLE.push(...)` reaches Dafny as `[0]`, so a `requires` on its length is false and every proof that uses it passes vacuously. Fix: prove a same-file helper that takes the table as a parameter, add a test for the real table's shape, and probe with a temporary `//@ ensures false`, which must fail.
- **Imported `typeof X[number]` unions become abstract types.** Fix: `//@ declare-type T = "a" | "b"` next to the function.
- **Truthiness of non-booleans fails** ("guard must be boolean"), for example `date ? 1 : 0`. Write `date != null ? 1 : 0`. A postfix `!` is not supported in specs either.
- **Text after `//@ extern name` is read as part of the name.** Put the reason on a plain `//` line above it.
- **`Math.ceil(a / b)` is modeled with reals,** and `/` inside a spec is real division. Nonlinear bounds then need a chain of `//@ ghost let` and `//@ assert` steps. `Math.round`, `Number.isFinite` and float literals in arithmetic are not supported: skip the function, or mark it `//@ extern` with no contract, which makes it opaque and assumes nothing.

- **Guards on array reads are erased.** With `const x = arr[i]`, lsc compiles `x === undefined` and `!x` to `false`, so the proof treats the guard as dead code and the contract silently covers only in-range indices. Fix: add `requires 0 <= i && i < arr.length` (and say so in the PR), or guard on `arr.length` instead of on the read.
- **A function with a loop can't be called from a spec** ("expression is not allowed to invoke a method"): the loop makes it a Dafny method, and so does an `//@ assert`. Fix: state its effect directly in the caller's contract, for example with a `forall`.
- **`for..of` indexes can't be named in invariants** (lsc names them internally). Fix: an indexed loop or a ghost counter.
- **Without `//@ verify`, lsc extracts the whole file,** so one unsupported expression anywhere (`new Array<number>(n)`) fails it. Fix: mark each proved function with `//@ verify` in any file that is not fully in the subset.

- **String-literal unions that start with a digit** (`"1400s"`) become Dafny constructors, which may not start with a digit. Fix: `//@ type string` directly above the type alias.
- **`Pick<...>` and inline object types reach Dafny unchanged.** Fix: `//@ declare-type Row { a: T; b: U }` with `//@ type param Row[]`, or `//@ type param FullInterface` when only picked fields are read.
- **Destructuring in `for (const [a, b] of pairs)` is mistranslated.** Use an indexed loop.
- **`as const` objects are dropped silently,** and the first sign is "unresolved identifier" where they are read.
- **A same-file callee needs its own `//@ verify`** in selective mode, or it is undeclared in the generated Dafny. A passing `gen` proves nothing; only `check` counts.
- **`Math.floor(a / b)` with a fractional `b` is emitted as integer division.** `//@ type b real` gives a real floor, but do not use a real model when it makes the code path under test unreachable: a mutation in that path still verifies, so the proof means nothing.
- **Induction over `.filter` or `.reduce` results can't close from TypeScript alone** (it needs a Dafny lemma). Drop that ensures.

- **Config objects often don't emit.** `as const` objects or arrays with mixed int and real fields, `Partial<Record<...>>` of decimals, records keyed by a type from another file, `Object.entries`, and `Math.round` in a module-level const fail at the Dafny step, not in lsc. Fix: leave the function out, or define a float export from an integer constant (`RATE = PERCENT / 100`) and check it is the same double.

## Workflow

- **A stale `.dfy` blocks checks after a code change.** Symptom: lsc warns that `<file>.dfy` "has modifications to generated lines (not additions-only)" and exits 1. Cause: lsc keeps `<file>.dfy` between runs and only adds to it. Fix: `lsc regen --backend=dafny <file>` (or delete the file's `.dfy` and `.dfy.gen`) after changing code. CI starts clean, so this is local only, and the nonzero exit means a stale file can't hide a regression.
- **lsc brings model SDKs.** `lemmascript` depends on `lemmascript-claimcheck`, which pulls the Anthropic, Bedrock and Vertex SDKs. A repo with a vendor or spend gate needs that gate run and the reason stated in the PR.
- **Hooks that force-delete branches.** Some harnesses block `git branch -D`. Delete throwaway remote branches with `git push origin --delete` and leave the local ref.
- **Server tests in a worktree without `.env`.** Env validation fails before any test runs. Inline dummy values that point at an unreachable host (`127.0.0.1:1`) so no test can reach a real database, and filter mixed files to their unit tests with `-t`.
- **A contract can pass a mutation that breaks the rule it was meant to state.** A first leagues contract accepted a `/4` to `/2` change because it only bounded the result. Fix: pick mutations that break the game rule itself (the divisor, the threshold, the order of checks), not only an out-of-range value.
- **Sparse worktrees break cross-package typechecks.** A client typecheck that reads the server's generated declarations reports hundreds of unrelated errors when the server build fails on symlink paths. Let CI's full checkout decide typecheck, and say so in the PR.
- **Dafny under load can pass a 120 s tool timeout.** Run batch verify and mutation loops in the background.
- **`.NET Dafny` vs Bayleaf solver mismatch.** Symptom: a proof passes locally and fails in CI (or vice versa). Cause: `.NET Dafny` (or Homebrew's formula) runs a different Z3 than the bundled Z3 inside Bayleaf. Fix: use Bayleaf everywhere, symlinked as `dafny` ahead of any system `dafny` on `PATH`. Because `bayleaf --version` prints the compatible Dafny version string rather than the Bayleaf release, verify the binary by SHA-256 digest or check that `dafny --help` mentions `bayleaf`.
- **Parallel `lsc` workers racing on the run log.** Symptom: corrupted or contended `.lemmascript/runs.jsonl` writes when running sharded workers. Fix: pass `LSC_RUN_LOG=false` when spawning parallel `lsc check` processes, and clear stale `.dfy` and `.dfy.gen` files before regenerating.
- **TS identifiers containing `$` fail in Dafny.** Fields such as `$type` are invalid in Dafny identifiers. Rename the field inside the proof boundary or patch the emitter to escape `$` (for example to `dollar_`).
- **Seed and mutation checks dropping per-file flags.** Symptom: `seed-sweep.sh` or mutation probes fail or time out on files that pass `lsc check`. Cause: `LemmaScript-files.txt` flags such as `--isolate-assertions` or `string-semantics: javascript-utf16` (`--unicode-char:false --allow-deprecation`) were dropped. Fix: preserve every per-file flag and pass `--boogie -randomSeed:<n>` directly under Bayleaf (even with `--standard-libraries`).
- **Proofs that pass locally can fail in CI.** Z3 is seed-sensitive, and nonlinear arithmetic and existentials are the usual cause. A proof that passed on a Mac failed on the Linux runner, and 5 of 8 local seeds reproduced the failure. Fix: before a file ships, verify its generated `.dfy` under 10 seeds with Bayleaf (`dafny verify --unicode-char:true --boogie -randomSeed:<n>`, adding `--standard-libraries` when it loads `Std.`) and require every seed to pass. Replacing `exists(k, arr[k] === x)` with `arr.includes(x)` (emitted as `x in arr`) made one proof pass on all seeds. A product of two variables (`roll * total`) is the other common cause, and `//@ assert` hints did not help: passing the product in from the caller made the proof linear and took it from 2 of 10 seeds to 30 of 30.
- **A mutation that deletes a cross-file call** fails with a resolution error, not a failed proof, and some mutants are equivalent (`<= 1` beside a not-self clause equals `=== 1`). Check that each mutant changes the rule.
- **A sweep test can be too weak to catch a change.** A first mutant (`+0.001`) changed no output anywhere in the domain. Fix: mutate the rewritten code and confirm the sweep fails before trusting it.
- **Formatters can reflow contract-adjacent code.** oxfmt splits a call whose argument is a callback over several lines; hoist the `.map(...)` into a `const` first.
- **`Math.ceil((a + b) / 2)` integer midpoint flakes under Z3 4.12.1.** `Math.ceil((a + b) / 2)` emits real division (`CeilReal`), causing seed failures; `Math.floor((a + b + 1) / 2)` is exact for integers, emits `JSFloorDiv`, and proves reliably across seeds.
- **`.filter(...)` loads `Std.Collections.Seq.Filter` and can hang Z3 4.12.1.** Replacing `.filter(...)` with an indexed `for` loop and loop invariants removes the `--standard-libraries` dependency, drops verification from minutes to under a second, and catches missing completeness clauses (`arr.includes`).
- **Float `0.0` literals emit as integer `0` in mixed branches.** Returning `0.0` in one branch and `band * mult` in a `real` branch fails typechecking (`int` vs `real`). Write `0 / 1` or coerce both branches to `real`.
- **`"none"` string unions, `Record` lookups, and inline TS gaps.** A `"none"` member in a string-literal union can collide in generated Dafny constructors (`//@ type string` avoids it). `Record<K, V>` indexing emits `Option<V>` even on total union keys (replace small `Record` lookups with an exhaustive `switch`). Always keep a TypeScript `interface` beside `//@ declare-type` so `tsc`/`tsrs` stays green alongside `lsc`.
- **Unsupported annotation syntax and signature churn.** `??`, postfix `!`, and inline callbacks fail in `//@ ensures` specs. Converting flat positional parameters to a destructured object breaks existing callers unless they already pass objects; add trailing optional parameters or `//@ type` annotations instead.
- **Filter contracts need completeness as well as soundness.** Ensuring only `forall(j, valid(\result[j]))` allows mutating `||` to `&&` or returning `[]`. Add a matching completeness clause (`forall(k, valid(items[k]) ==> \result.includes(items[k]))`).
- **Naive `sed` mutation scripts flip comment lines.** Skip `//` comment lines when injecting semantic mutants, otherwise code and `//@ ensures` mutate together and the mutant passes silently.
- **CI runner timeouts and batch startup cost.** Serial `lsc check` stays faster than per-file `xargs` (which pays .NET and Z3 startup per file), so raise `timeout-minutes` or shard cleanly before a large suite reaches 15 minutes.

## Parallel agents

- **Shared backup paths swap files between agents.** Symptom: an agent's source file suddenly holds another agent's module. Cause: two agents' mutation checks backed up to the same fixed path in a shared scratchpad, so each restore copied the other's file. Fix: the brief tells every agent to keep backups inside its own worktree (`.lemmascript/mut-<file>.bak`, already git-ignored) or to use `mktemp`, and to commit after each proved file so a restore can come from git.
