# Prose-to-Code Audit & Blinded Ablation

Audit all unstructured agent-facing text (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`,
`.claude/skills/`, `.agents/skills/`, `.cursor/rules/`, `.cursorrules`, and architecture
or spec Markdown docs) and replace as much of it as possible with executable code, types,
lints, and tests. Then prove empirically what text earns its context window.

## 1. Inventory

List every doc, rule, and skill file with its byte size (`wc -c`). Classify each claim
into one of three buckets:

| Classification | Criterion | Action |
|---|---|---|
| Restates code or types | Duplicates signatures, schemas, directory layout, or config already readable in code | Delete |
| Mechanically enforceable | Describes an invariant, naming rule, boundary, formatting rule, or workflow check a tool can verify | Convert to a linter rule, compiler or type check, typed API, or test, then delete the prose |
| Irreducible judgment call | Requires context-dependent engineering judgment automated checks cannot verify | Candidate to keep only if concise; test in Stage 3 |

## 2. Prune and enforce

1. Implement the mechanically enforceable rules first in CI, lints, type definitions, or tests.
2. Verify the new automated checks catch violations directly.
3. Delete all dead prose (restatements and newly enforced rules).
4. Shrink root instructions (`CLAUDE.md` / `AGENTS.md`) to only the commands, boundaries, and irreducible judgment calls automated checks cannot catch.

## 3. Blinded ablation eval

Before keeping any remaining instructions or skills, run a controlled ablation:

1. Pick 1 to 2 representative real tasks from the repo, each with an objective scoring rubric and automated stress tests.
2. Pre-register a prune rule before running (for example: drop the larger text set unless its median score beats the smaller set by at least 2 points).
3. Run 3 fresh, isolated replicates per condition on clean commits that differ only in the agent text under test:
   - `A`: full current instructions and skills
   - `B`: domain-only instructions
   - `C`: minimal root instructions only (`0` skills or extra docs)
4. Audit transcripts for leaks: check which doc and skill files the agent actually opened during the run versus what merely sat in the system prompt or context.
5. Grade blinded diffs and built artifacts only (strip branch names, commit SHAs, and agent notes) using a separate judge model paired with the automated probe tests.

## 4. Scorecard and final prune

Output a scorecard with:

- Byte counts before vs after by file and condition (`A`, `B`, `C`)
- Replicate scores, medians, and probe pass rates per condition
- Opened vs unopened docs and skills from transcript audits (list every file never opened)
- Where extra text helped, had no effect, or hurt

Apply the pre-registered prune rule strictly:

- Delete every remaining doc, skill, or section that fails the prune rule.
- Convert any recurring failure mode observed during evaluation into a test, type constraint, or lint check rather than adding new prose.
