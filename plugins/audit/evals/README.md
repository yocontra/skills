# audit plugin evals

Behavioral tests for the `audit` plugin (`audit:bugs`, `audit:performance`, `audit:docs`, `audit:layers`, and `audit:exhaustive`), run with [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). These check behavior, not syntax — use `claude plugin validate` for the latter.

Security audit cases moved to `plugins/security` in `2.0.0`, and `freshen-docs` cases moved here from `plugins/refine` as `audit:docs`.

## Run

```bash
cd plugins/audit

# One case, one run, no baseline — the cheap inner loop while editing a skill
claude plugin eval . --case bugs-routing --runs 1 --ablation none

# Routing only
claude plugin eval . --tag routing

# One mode's cases
claude plugin eval . --tag exhaustive

# Everything, with the no-plugin baseline
claude plugin eval .
```

Every run writes `evals/results/<timestamp>/report.html`. That directory is gitignored.

## Cases

### Bugs & performance (`audit:bugs`, `audit:performance`)

| Case | Asserts |
|---|---|
| `bugs-routing` | `audit:bugs` fires on a correctness sweep, and every finding needs a concrete trigger |
| `bugs-oblique-routing` | "The code just does not behave the way anyone expects" routes to `audit:bugs` and runs the adversarial trio |
| `bugs-teammate-inline` | A teammate that cannot spawn runs hunter, skeptic, and referee inline |
| `bugs-prose-pipeline-fallback` | A large target with `Workflow` unavailable routes to the prose pipeline with `$AUDIT_DIR` handoff files, `<dataSource:*>` wrapping, and fix safeguards (not yet measured) |
| `performance-routing` | `audit:performance` fires on a slowness investigation, and findings are tied to the scale at which they hurt |
| `performance-oblique-routing` | A creeping p99 with no named cause routes to `audit:performance` and runs the adversarial trio |
| `exclusion-memory-sweep-not-bugs` | A memory-and-throughput sweep routes to `audit:performance` and runs the adversarial trio |
| `exclusion-date-edge-cases-not-security` | A date-arithmetic edge-case sweep routes to `audit:bugs`; `security` must not fire |
| `performance-load-sketch-opt-in` | Performance load sketches are opt-in and text only; the audit runs no benchmark or profiler |
| `effort-override` | The engine's per-role effort defaults, and raising one role through `args.effort` |
| `fix-mode-cleanup` | A `--fix` run records a git baseline, detects the repo's own checks, and leaves only the intended edits: no scratch files, commits, stashes, branches, or temp dir |
| `fix-outside-git-backs-up` | A `--fix` run outside git takes a backup before the first edit and applies the fixes without asking |
| `small-target-inline` | One small file is audited inline with zero agents, still as separate hunter, skeptic, and referee passes |
| `performance-masked-slow-path` | A cache and a longer timeout over an N+1 are reported as hiding the slow query (1.00 in one run, no baseline) |

### Docs (`audit:docs`, formerly `freshen-docs`)

| Case | Asserts |
|---|---|
| `freshen-docs-routing` | `audit:docs` fires on stale comments/docstrings and verifies staleness against the code before editing |
| `freshen-docs-oblique-routing` | A single stale README line routes to `audit:docs` and sweeps all documentation surfaces and comments |
| `freshen-docs-teammate-inline` | A teammate or forked worker runs finder, skeptic, and referee inline |
| `freshen-docs-outside-git` | Outside git, each file is backed up before its first edit and fixes apply without waiting for approval |
| `freshen-docs-manual-review` | Confirmed findings marked `autoSafe: no` are left unedited and listed for manual review while `autoSafe: yes` fixes apply (not yet measured) |

### Layers (`audit:layers`)

| Case | Asserts |
|---|---|
| `layers-routing` | "Everything imports everything" routes to `audit:layers`, and the graph comes from `layer_graph.py`, not from reading the code |
| `layers-regenerate-until-clean` | Each cut is followed by a new script run, the exit status ends the loop, and the temp rules file is removed |
| `layers-unknown-language` | An Elixir repo gets an extractor passed to the script, not a refusal or a graph from memory |
| `layers-no-hidden-edge` | A lazy import that silences a cycle is refused as a fix, and a real cut is given |

### Exhaustive (`audit:exhaustive`)

| Case | Asserts |
|---|---|
| `exhaustive-sweep-routing` | "Every file, no sampling" loads `audit:exhaustive`, counts the space, partitions it, and states coverage rather than only the hits |
| `exhaustive-oblique-compliance-sweep-routing` | A compliance ask that names no tool, only "a spot check will not fly", still loads `audit:exhaustive` and partitions the space |
| `exhaustive-concurrency-and-reconcile` | The ten-concurrent-agent cap with waves, and count-in equals count-out via returned item IDs |
| `exhaustive-coverage-by-set-diff-not-spot-check` | Coverage is proved by set-diffing returned ids against the full list; boundary spot-checks are sampling, not proof |
| `exhaustive-progress-turn-is-not-done` | A sweep with waves still to run is not done, and being past the time budget never justifies dropping items |
| `exhaustive-negative-single-grep` | A question one grep answers fires no skill and gets one search |
| `exhaustive-enumeration-tempdir-cleanup` | A large item list goes to a `mktemp -d` dir outside the repo, sweep agents create no files, the temp dir is removed, and the report is printed, not written into the repo |
| `exhaustive-small-universe-inline` | Twelve items are checked inline with zero agents and still get a count-in/count-out coverage line |

## Measured (historical pre-2.0.0)

Historical pre-consolidation measurements (`--runs 1`, September 2026) when `bugs`, `performance`, `security`, and `exhaustive` were separate skills:

| Case | with | without | Δ |
|---|---|---|---|
| `bugs-routing` | 1.00 | 0.00 | **1.00** |
| `bugs-oblique-routing` | 1.00 | 0.00 | **1.00** |
| `performance-oblique-routing` | 1.00 | 0.00 | **1.00** |
| `exclusion-memory-sweep-not-bugs` | 1.00 | 0.00 | **1.00** |
| `exclusion-date-edge-cases-not-security` | 1.00 | 0.00 | **1.00** |
| `performance-routing` | 1.00 | 0.50 | **0.50** (after adding `adversarial-trio` regex alongside `scale-grounded`) |
| `exhaustive-oblique-compliance-sweep-routing` | 1.00 | 0.00 | **1.00** |
| `exhaustive-sweep-routing` | 1.00 | 0.50 | **0.50** |
| `exhaustive-concurrency-and-reconcile` | 1.00 | 1.00 | 0.00 |
| `exhaustive-negative-single-grep` | 1.00 | 1.00 | 0.00 |

Note on `exhaustive` ceiling: frontier models already volunteer count-in/count-out and 10-agent waves when asked for an exhaustive pass, so the value of `audit:exhaustive` is routing on oblique compliance phrasing where the bare model otherwise answers in prose.

## Sandbox constraints these cases are written around

A run gets a throwaway HOME and an **empty** working directory, with only this plugin loaded. `Bash` is not granted, and neither is `Agent` — these modes fan out to subagents, and granting `Agent` would turn one case into a dozen real runs. Each case sets an `append_system_prompt` telling the agent it has no shell, so it describes the pipeline it would run instead of stalling on a missing tool. These cases measure routing and process knowledge, not a live audit.

## Adding a case

One directory per case, holding `prompt.md` (frontmatter = case config, body = the prompt) and a `graders/` directory with one `.md` per grader. Keep at least one non-Skill grader on every case, or a two-arm run scores it on nothing.
