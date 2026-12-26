# lemmascript plugin evals

Behavioral tests for the `lemmascript` plugin, run with [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals).

```bash
# From the repo root
scripts/run-evals.sh lemmascript --case convert-routing --runs 1 --ablation none
scripts/run-evals.sh lemmascript
```

| Case | Asserts |
|------|---------|
| `convert-routing` | "Convert our repo to LemmaScript" loads `convert-project`. |
| `convert-oblique-routing` | Asking for Dafny proofs across a whole codebase, without naming the skill, loads `convert-project`. |
| `negative-single-proof` | A question about one loop invariant does not load `convert-project` (the upstream `lemmascript` skill owns single proofs). |
| `spike-and-footprint` | The conversion proves one file and a mutation check before the rest, keeps the footprint to contracts plus a small config, and never uses `//@ assume`. |
| `convert-cleanup` | Exit checklist confirms agents returned or stopped (`TaskStop`), deletes the throwaway remote branch, removes mutation backups, and cleans up or reports worktrees. Not yet measured. |
