---
name: audit
description: Audit code and docs for unknown bugs (races, edge cases), slowness/memory bottlenecks, stale comments/docstrings/docs, or spaghetti dependencies (package graph from code, import cycles, inverted layers), or sweep every item in a fixed set (file, endpoint, row) with 100% coverage, no sampling. Security audits use `/security:security`.
effort: high
---

$ARGUMENTS

# Audit

Pick the mode from `--mode bugs|performance|docs|layers|exhaustive` or infer it from the request, then follow that mode's reference file. Security vulnerability and CVE audits belong to `/security:security`, not this skill.

| Mode | Use when | Reference | Workflow |
|---|---|---|---|
| `bugs` | Unknown correctness bugs: logic errors, race conditions, edge cases | [bugs.md](references/bugs.md) | `../../workflows/bugs/audit.js` + `audit.config.json` |
| `performance` | Bottlenecks at realistic scale: slow queries, N+1, memory leaks, blocking I/O | [performance.md](references/performance.md) | `../../workflows/performance/audit.js` + `audit.config.json` |
| `docs` | Stale comments, docstrings, TODOs, and docs (code is authority; prose only changes) | [docs.md](references/docs.md) | `../../workflows/freshen-docs/audit.js` + `audit.config.json` |
| `layers` | Spaghetti: tangled dependencies, import cycles, packages that import upward | [layers.md](references/layers.md) | none, runs inline on `../../scripts/layer_graph.py` |
| `exhaustive` | Every item in a named set must be checked individually (100% coverage, no sampling) | [exhaustive.md](references/exhaustive.md) | `../../workflows/exhaustive/sweep.js` |

## Shared conventions

The adversarial modes (`bugs`, `performance`, `docs`) share [agent-protocol.md](../../shared/agent-protocol.md) and [prose-pipeline.md](../../shared/prose-pipeline.md). `exhaustive` is a separate partition-and-reconcile pipeline that uses only the spawning rules in [Agent contracts](../../shared/agent-protocol.md#agent-contracts). `layers` is a script-driven loop that always runs inline and uses only the fix-mode safeguards; the path table and cost knobs below do not apply to it.

### Choose the path

| Target | Path | Agents |
|---|---|---|
| Adversarial modes: 1–3 small files (~500 lines max) | **Inline.** Run recon, hunter/finder, skeptic, and referee passes yourself in order, with the same prompts and verdict block. | 0 |
| `exhaustive`: under ~25 items | **Inline.** Check each item yourself, tick it off, and print the coverage report. | 0 |
| Teammate or forked worker | **Inline** at any size. You cannot spawn agents, so do not try a spawn first. | 0 |
| Larger, with `Workflow` tool | **Workflow** (see the mode's reference for `scriptPath` and args). | 5–25 per cycle (or ⌈N/25⌉ + 1 for `exhaustive`) |
| Larger, without `Workflow` tool | **Prose pipeline** ([prose-pipeline.md](../../shared/prose-pipeline.md), or the prose path in [exhaustive.md](references/exhaustive.md)). | same |

### Budget and cost knobs

State the expected wall-clock budget before launch and report `elapsed Ns / budget Ns` while running. At 2× budget with agents still running, read the workflow journal ([OPERATIONS.md](../../shared/OPERATIONS.md)) instead of waiting blind.

- **Adversarial modes:** ~4 min for a constrained scope or ~10–12 min for a whole project per cycle. Fan-out is 1 recon + 1–6 hunters/finders + 1 dedup + ~2 agents per 4 findings (+ PoC/fix when enabled). Effort defaults to `low` for recon/triage/dedup, `medium` for hunters/PoC/fix, and `high` for skeptics/referees. Override per role with `args.effort` (for example `{ hunter: "high" }`) or `args.model` (for example `{ hunter: "sonnet" }`). Lower `effort` before downgrading a model: another model forfeits prompt-cache sharing with this session, so only downgrade wide phases (hunters/recon) and keep skeptics and referees on the session model.
- **`exhaustive` mode:** ~4 min per wave × ⌈N / (25 × 10)⌉ waves, plus verification. Each 25 items costs 1 sweep agent (max 10 concurrent per wave), plus 1 verifier. Lower sweep effort first (`effort: { sweep: "low" }`) before `model: { sweep: "sonnet" }`, and keep `verify` at `high`.

### Modes, safeguards, and rules

- **Report vs fix:** `bugs` and `performance` default to report-only; `--fix` runs one fix pass and `--forever` repeats full sweeps up to 10 cycles. `docs` defaults to `applyFixes: true` for auto-safe prose fixes only (never code), unless report-only is requested. `layers` edits code until its script exits clean, unless report-only is requested.
- **Fix-mode safeguards:** Before the first fix, detect the project's own checks (CI, Makefile, package scripts, language manifests, docs) and run them as a baseline; record git baseline state (`status`, `HEAD`, `branch`, `stash`) in `$AUDIT_DIR`, or pass `args.backupDir` outside git so every file is backed up before its first edit. After fixing, re-run checks and verify the post-run diff.
- **Spawning:** Never pass `name` to `Agent`, and keep at most 20 concurrent subagents in the session.
- **Output:** Print the verdict block (`VERDICT: ISSUES_FOUND | CLEAN` or exhaustive coverage report) in the conversation; write a report file only when the user names a path. Finish the mode's checklist and [exit checklist](../../shared/agent-protocol.md#exit-checklist) before ending.
