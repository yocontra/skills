---
name: convert-project
description: Convert a whole TypeScript project to LemmaScript - Dafny-proved //@ contracts using Bayleaf across every module that fits, with a tiny repo footprint. Triggers on convert to LemmaScript, adopt LemmaScript, formally verify this codebase. One proof or one contract → upstream lemmascript skill.
effort: high
---

$ARGUMENTS

# Convert a project to LemmaScript

Add [LemmaScript](https://lemmascript.org) to an existing TypeScript project and prove contracts on every function that fits its subset, so the result reads like a pull request a maintainer accepts on sight: mostly `//@` comment lines, a few lines of config, no machinery.

Proof technique (how to write an invariant, read a counterexample, review a proof) belongs to the upstream skills from `midspiral/lemmascript-skills`. Install them first if they are missing (`git clone https://github.com/midspiral/lemmascript-skills` into the harness's skills directory) and load `lemmascript` before writing contracts. This skill owns the project-wide process around them.

## The footprint rule

Every decision below follows from one test: would a maintainer reviewing "convert to LemmaScript" say "that slotted in easily"? So the converted repo gains only:

| Change | Size |
|---|---|
| `//@` contracts in existing source files | the bulk of the diff |
| `lemmascript` and `@ontoapp/bayleaf` (`>= 0.8.0`) `devDependencies` pinned to exact versions, plus one `verify` script (`lsc check --backend=dafny`) | 3 lines |
| `lemmascript.json`: `{ "proof-dir": ".lemmascript", "unread-annotations": "error" }` | 1 file |
| `LemmaScript-files.txt`, one path per line, sorted | 1 file |
| One CI job: package-manager setup, optional `~/.cache/bayleaf` cache, `<pm> run verify` (`@ontoapp/bayleaf` exposes `bayleaf` and `dafny` in `node_modules/.bin/`, auto-downloads the SHA-256-verified native binary on first run, and falls back to WASM) | about 15 lines |
| One line in the agent instructions file (`AGENTS.md`/`CLAUDE.md`/`GEMINI.md`), if the repo has one | 1 line |

Not added: custom runner scripts, coverage manifests, ratchet files, vendored tools, a docs page, new `core/` directories, committed generated files, committed claimcheck output. `.lemmascript/` writes its own `.gitignore` (`*`), so generated Dafny, run logs and blobs never reach git.

Code changes are allowed only where a proof needs them: braces around a one-statement loop body so invariants fit, a pure helper extracted in the same file from an async or I/O function, or an integer form of float math that gives identical output. Runtime behavior never changes.

## Process

Work in git worktrees, one branch per module group, each opened as its own small PR stacked on the foundation PR. Keep the default branch green after each merge.

### 1. Detect the stack

Read, do not ask: package manager and lockfile, runtime rules in the agent instructions file (`AGENTS.md`/`CLAUDE.md`/`GEMINI.md`; some repos forbid Node or npm), CI provider and how existing jobs set up dependencies, test runner and where tests live, lint and prose gates, and how checks are wired into hooks. Note anything that conflicts with the upstream defaults (the reusable `verify.yml` runs `setup-node` and `npm ci`). See [references/toolchain.md](references/toolchain.md).

### 2. Spike, with pass/fail gates

Stop and report if a gate fails; do not build on a broken toolchain.

1. `@ontoapp/bayleaf` at the pinned version provides `bayleaf` and `dafny` in `node_modules/.bin/` (auto-loading the cached native binary or falling back to WASM, with no `.NET` SDK; verify it does not fall back to `.NET Dafny`, so local Z3 matches CI), and `lsc` runs under the repo's runtime (`bun --bun`, `npx`, `pnpm exec`).
2. One small integer-only file proves end to end, with `proof-dir` honored.
3. A mutation check fails: flip one comparison, `lsc regen`, `lsc check` must exit nonzero.
4. The repo's lint, format, docs and prose gates are unchanged by the new files.

### 3. Foundation PR

The footprint table, plus the spiked file as the first proved file. Prove the CI job both ways: it passes on the PR, and it fails on a throwaway branch with a deliberately broken contract (trigger it with `workflow_dispatch` so no draft PR is needed). Delete the throwaway remote branch afterwards. If `lemmascript` brings model SDKs through claimcheck and the repo has a vendor or spend gate, run that gate and say in the PR that nothing imports them.

### 4. Survey candidates

Run inline (0 agents) for small repos (under ~20 source files or a single package), or when you cannot spawn. For larger multi-package repos, fan out read-only exploration capped at one line per exported function to list and classify every exported function:

- **Tier A, integer-only:** prove as is.
- **Tier B, float math:** prove only after an identical integer rewrite ([references/rescale.md](references/rescale.md)), otherwise out of model.
- **Tier C, out of model:** `await`, `Date`, `Math.random`, regex, JSON, bitwise, rendering, physics. Extract a pure decision from it where one exists ([references/in-place-extraction.md](references/in-place-extraction.md)); leave the rest.

Order groups by stakes: money, rewards, caps and rate limits, progression, then everything else.

### 5. Module PRs, in parallel

For 1–2 small modules, work inline (0 agents). For larger scopes, spawn one agent per module group, each in its own worktree branched from the foundation branch. Give every agent the same brief: the footprint rule, the placement facts and pitfalls ([references/pitfalls.md](references/pitfalls.md)), the per-function check below, safety rules for the repo (no installs, no database tests against a developer's database, backups only inside the agent's own worktree, a commit after each proved file), and a report cap (at most 3 sentences per function plus a terse list of new pitfalls). Cap parallel agents by disk and usage, not by agent slots: on a nearly full disk, use sparse worktrees (`git worktree add --no-checkout`, then `git sparse-checkout set` with the CI's code-only pattern) and a symlinked `node_modules`.

**Cost & budget:** Expose `--model <worker-model>` for mechanical module proofs (keeping review on the session model); downshifting forfeits prompt-cache sharing, so use a cheaper model only across 4+ wide module groups. State an advisory time budget before launch (for example ~10 min per wave) and pass `elapsed Ns / budget Ns` in each worker prompt.

Per function:

1. The contract proves, with no `lsc does not read this annotation` warnings (treat them as errors).
2. It proves under 10 Z3 random seeds with the pinned Bayleaf solver CI uses, not only the default seed: run `"${CLAUDE_PLUGIN_ROOT}/skills/convert-project/scripts/seed-sweep.sh" <repo>` ([source](scripts/seed-sweep.sh)). Set `LSC_RUN_LOG=false` when running workers in parallel. A flaky proof fails CI later.
3. A mutation check on each file fails as expected.
4. A test calls the function with inputs that satisfy its `requires`, so the proof is not vacuous.
5. The existing tests pass.

Never `//@ assume`. Use `havoc`/`extern` only for real I/O, each with a reason. Proof budget: after two failed attempts on one function, weaken the contract to what proves from TypeScript alone, or leave the function out and report it. If a proof only closes with hand edits to a `.dfy` file, leave it out: those files are not committed.

When the agents finish, review each branch yourself: diff size, contract quality (bounds, monotonicity, minimality, caps, closed forms, not restatements of the body), behavior unchanged. Rebase each onto the latest foundation branch (conflicts are limited to `LemmaScript-files.txt`; keep it sorted), run the repo's full checks, and open the PR with an E2E matrix.

### 6. Close out

Every exported function is either proved or listed as out of model with a reason, in the final report (not in a committed manifest). Optional components and follow-up PRs, each only when it earns its footprint:

- `lemmascript-guard` where a generated `*.guarded.ts` replaces hand-written validation (run it in log-only mode before enforcing, since deployed clients send today's inputs).
- `lemmascript-seal` once contract drift becomes a real problem, `lemmascript-quint` for multi-actor state machines, and `claimcheck` locally with `--claude-code`.
- **Follow-up guardrail and CI scaling PR (separate from conversion PRs):** once the suite grows (`30–100+` files) or maintainers want strict ongoing enforcement, see [references/ci-and-scaling.md](references/ci-and-scaling.md) for caching `~/.cache/bayleaf` (or air-gapped SHA-256 tarball pinning via a composite action), change-scoped sharded PR verification, a read-only `.lemmascript-cache` warmed on `main`, scheduled mutation and 10-seed sweeps with a shrink-only survivor baseline, and categorized exemption enforcement (`// lemmascript-exempt(<category>): <reason>`).

Say which optional items were left out and why.

## Exit checklist

Keep this list current. A turn that ends with an item open is a progress report, not the end. Continue, or name the blocker.

- [ ] Every spawned agent has returned or been stopped with `TaskStop`.
- [ ] The throwaway remote branch from the CI failure check is deleted (`git push origin --delete`).
- [ ] Mutation backup files (for example `.lemmascript/mut-*.bak`) created during checks are removed.
- [ ] Merged or unused worktrees are removed and pruned (`git worktree remove` / `git worktree prune`); open PR worktrees are listed with their PR status.
- [ ] The final report is printed.

## Report

End with: PRs opened with their CI state, functions proved per module with the key property, functions left out with reasons, footprint (non-comment lines added outside source files), new pitfalls added to the log, and an Assumptions list for every default chosen without asking (backend, pins, claimcheck mode, optional components skipped).
