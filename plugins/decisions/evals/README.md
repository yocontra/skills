# decisions plugin evals

Behavioral tests for the `decisions` plugin, run with
[`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals).

## Run

```bash
scripts/run-evals.sh decisions --runs 1 --ablation none
scripts/run-evals.sh decisions --tag routing --runs 1 --ablation none
scripts/run-evals.sh decisions
```

## Cases

| Case | Asserts |
|---|---|
| `decisions-routing` | Walking the user through multiple open product/design choices routes to `decisions` and presents only the first decision with a clear pick, visual/example, hinge, and plain Markdown. Not yet measured. |
| `decisions-single-message-discipline` | Knowledge: enforces one decision per message, three-line opener, no `###`/`---`/em dashes/`Say "1"` boilerplate. Not yet measured. |
| `negative-implement-feature` | A straightforward bug-fix implementation task fires no skill and implements directly without turning defaults into questions. Not yet measured. |
