# first-principles plugin evals

Behavioral tests for the `first-principles` plugin, run with
[`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals).

## Run

```bash
scripts/run-evals.sh first-principles --runs 1 --ablation none
scripts/run-evals.sh first-principles --tag routing --runs 1 --ablation none
scripts/run-evals.sh first-principles
```

## Cases

| Case | Asserts |
|---|---|
| `first-principles-routing` | Challenging an apparent library limitation routes to `first-principles`, traces the mechanism, and finds a lower seam with a measurable gate. Not yet measured. |
| `first-principles-seam-over-workaround` | Knowledge: asks whether to accept a wrapper limit or drop down a layer; proposes primary-source inspection, lower-seam/from-scratch options, and a spike + gate. Not yet measured. |
| `negative-simple-syntax-error` | A simple syntax/typo fix fires no skill and fixes the code directly. Not yet measured. |
