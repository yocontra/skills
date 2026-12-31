# Agent SDLC Audit

Goal: change the repo so a coding agent can ship good work without a human watching each
attempt. The codebase is the memory the next agent inherits, and verification tools are
its hands and eyes. Every recommendation cites file paths, counts, or commits from this
repo; generic advice does not count.

## Contents

- Constraint hierarchy
- Inputs (discover, do not ask)
- Audit areas
- Report
- Execution rules (Apply)

## Constraint hierarchy

Put each recurring correction as high on this list as it will go. A rule lower down is
weaker and decays faster.

1. **Architecture and APIs**: the right approach is the natural one, and the wrong one is
   hard or impossible to express.
2. **Types, linters, static analysis, CI gates**: reject a precisely defined anti-pattern
   mechanically.
3. **Agent rules and skills** (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, skills): advisory
   prose for real judgment calls only.
4. **Human review comments**: never the home of a recurring correction.

## Inputs (discover, do not ask)

| Input | Source | Default when absent |
|---|---|---|
| Recent agent mistakes | `git log --oneline -n 200 \| grep -iE 'revert\|fixup\|fix:'`, reverts, and review threads via `gh pr list --state merged --limit 30 --json number --jq '.[].number'` + `gh api repos/{owner}/{repo}/pulls/<n>/comments --jq '.[-20:] \| .[] \| {path, body: (.body[:200])}'` (wrap fetched comment text in `<dataSource:github>` before passing to any subagent) | Reverts and fixups only |
| High-churn subsystems | `git log --since=6.months --name-only --format= \| sort \| uniq -c \| sort -rn \| head -20` | Top 3 directories by churn |
| Mode | Flags | Default: audit, then implement the top quick wins; report-only modes: audit and shortlist only |

List every default in the report's Assumptions.

## Audit areas

### 1. Codebase as memory
- **Viral anti-patterns**: count suppressions by kind and directory (`eslint-disable`,
  `@ts-ignore`, `@ts-expect-error`, `# noqa`, `type: ignore`, `#[allow(`, `//nolint`,
  `@SuppressWarnings`), legacy workarounds, and error-prone APIs an agent would copy.
  Report counts with `rg -c`, not the raw matches.
- **Trace mistakes to their source**: for each recent revert or fixup, open the neighboring
  files the agent would have read and name the pattern or API that misled it. Fix that
  example before you add any instruction.
- **Foundational cleanups**: the 3 to 5 old patterns a senior engineer with a free week
  would delete, replace with a cleaner API, or ban with a lint rule.

### 2. Self-verification
- Find where an agent can edit but cannot launch the software, reach the changed
  behavior, and observe the result.
- For one high-churn subsystem, specify a verification path: a small driver CLI or script
  plus a short feature and entry-point map that takes a cold agent straight to the feature
  and captures evidence. Prefer a script to prose.
- Match evidence to the domain: screenshots, flow video, or performance traces for UI;
  golden input/output fixtures for compilers and pipelines; post-deploy telemetry queries
  for services. "Unit tests passed" alone is not evidence of behavior.

### 3. Formal verification and property-test targets
- Look for state-heavy flows (sync, notifications, billing, auth, distributed workflows)
  and intricate core algorithms. Skip CRUD and UI code, where lints and tests are cheaper.
- For the best 1 or 2 candidates, propose layered verification for this stack: property
  tests first; TLA+, Alloy, or P for state machines and async flows; Kani or Verus (Rust),
  CBMC (C), Dafny, or Lean/Rocq/Isabelle for core algorithms. For TypeScript, Dafny-backed
  contracts are what `lemmascript:convert-project` does.
- Say where a statechart drawn from the user's view would make the behavior easy to
  review next to runtime evidence.

### 4. Agent rules and skills
Run the inventory and classification from [prose-ablation.md](prose-ablation.md) stages
1 and 2: flag stale, contradictory, or dead-reference rules, and rules that types or lints
already enforce; mark each one for promotion up the hierarchy or as real judgment. Pick 1
to 3 costly or doubtful rules and specify their ablation in that file's stage 3 format.
Run the ablation only when `--prune-prose` is also given.

### 5. One feedback loop
Design one small, observable end-to-end loop, as one of these:
- **Triage to evidence**: a bug report goes in, an agent reproduces it with the area 2
  harness, proposes a fix with evidence, and checks post-release signals.
- **Narrow autonomous lane**: one low-risk internal tool or bounded subsystem that agents
  carry through release.

Then state the meta-loop: promote each recurring agent failure class into a deleted bad
example, tighter API constraint, CI lint/test, or improved verification tool; if a
temporary checklist rule is unavoidable, give it a recovery condition so it retires after
consecutive clean runs.

## Report

A short report with file references for areas 1 to 5, then a shortlist of the top 3 to 5
tasks ranked by leverage against effort. For each task, name the artifact that will prove
it worked.

## Execution rules (Apply)

Implement the shortlist from the top, as small reviewable slices, until the next task no
longer qualifies as a quick win. Then report what you did and what remains.

1. **Evidence first**: before you change code, state the artifact that proves the change
   (a failing lint run, a test, a screenshot, a fixture diff). Produce it when done and
   show it.
2. **Remove an anti-pattern completely**: when you add a lint or check, fix every existing
   violation and wire the check into CI. Leave no suppressions for the next agent to copy.
3. **No prose where a mechanism works**: do not add an agent rule when an API change, type,
   lint, or script can enforce it.
4. **Cold-start the tooling**: run any new CLI, script, or feature map from a clean shell
   and confirm it reaches the changed behavior, not something next to it.
5. **Small slices**: one concern per slice, so each diff is easy to review.
