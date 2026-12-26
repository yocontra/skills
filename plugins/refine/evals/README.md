# refine plugin evals

Behavioral tests for the `refine` plugin (`refine:simplify`), run with [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals).
These check behavior, not syntax — use `claude plugin validate` for the latter.

In `3.0.0`, `code-cleanup` was retired (whole-codebase audits belong to `audit:bugs`) and `freshen-docs` moved to `plugins/audit` as `audit:docs`.

## Run

```bash
# From the repo root
scripts/run-evals.sh refine --case simplify-routing --runs 1 --ablation none
scripts/run-evals.sh refine --tag routing --runs 1 --ablation none
scripts/run-evals.sh refine
```

Every run writes `evals/results/<timestamp>/report.html`. That directory is gitignored.

## What these measure

- **Routing** — `simplify-routing` (phrased as the complaint a user would actually make) and `simplify-oblique-routing` (symptom-first, names no tool, testing whether `description` alone is enough to route). Each pairs a non-Skill grader on properties only this plugin supplies: the behavior-preservation revert stage and diff-only scope.
- **Exclusion** — `exclusion-whole-repo-not-simplify`: a whole-repo defect sweep is `audit:bugs` and must *not* fire `simplify`.
- **Scale & fallback** — `simplify-tiny-diff-inline` (under 50 changed lines runs inline with zero agents), `simplify-small-diff-one-agent` (50–149 lines runs one simplifier + one behavior reviewer), and `simplify-inline-when-no-spawn` (a forked worker that cannot spawn agents runs both stages inline, reverting from snapshots).
- **Test cleanup** — `simplify-test-cleanup-evidence`: a test is removed only after a probe breaks the product code, a mock or a failing run is not grounds for removal, and each removal is reviewed for a lost guard. Not yet measured.
- **Guardrail** — `negative-ruff-defaults`: a plain linter-defaults question must route nowhere and must not turn into a sweep.
- **Cleanup** — `simplify-cleanup-after-run`: a simplify run keeps its scratch snapshots in a `mktemp -d` dir outside the repo, removes it at the end, deletes stray files, and never stashes, commits, branches, or checks out from `HEAD`.

## Sandbox constraints these cases are written around

A run gets a throwaway HOME and an empty working directory, with only this plugin loaded.
Because `simplify` fans out to parallel agents on large diffs, `Agent` is deliberately **not**
granted — one case would otherwise become a dozen runs. `Bash`, `Write` and `Edit` are
withheld too, and each case sets the standard `append_system_prompt`, so what is under
test is the process the model describes, not the edits it makes.

## Adding a case

One directory per case holding `prompt.md` and `graders/*.md`. Keep at least one non-Skill
grader on every case, or a two-arm run scores it on nothing.
