# lemmascript plugin evals

Behavioral tests for the `lemmascript` plugin, run with `claude plugin eval`.

```bash
cd plugins/lemmascript
claude plugin eval . --case convert-routing --runs 1 --ablation none
claude plugin eval .
```

| Case | Asserts |
|------|---------|
| `convert-routing` | "Convert our repo to LemmaScript" loads `convert-project`. |
| `convert-oblique-routing` | Asking for Dafny proofs across a whole codebase, without naming the skill, loads `convert-project`. |
| `negative-single-proof` | A question about one loop invariant does not load `convert-project` (the upstream `lemmascript` skill owns single proofs). |
| `spike-and-footprint` | The conversion proves one file and a mutation check before the rest, keeps the footprint to contracts plus a small config, and never uses `//@ assume`. |
