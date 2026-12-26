# api-design plugin evals

Behavioral tests for the `api-design` plugin, run with
[`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals).

## Run

```bash
scripts/run-evals.sh api-design --runs 1 --ablation none
scripts/run-evals.sh api-design --tag routing --runs 1 --ablation none
scripts/run-evals.sh api-design
```

## Cases

| Case | Asserts |
|---|---|
| `api-design-routing` | Designing a new client API routes to `api-design`, starts from concrete call sites, and stops at the proposed API shape without unasked implementation. Not yet measured. |
| `api-design-six-lenses` | Knowledge: auditing a bloated type + helper pair flags illegal states, duplicate derived state, and complected axes using the six lenses. Not yet measured. |
| `api-design-audit-fanout` | Codebase audit (`audit <path>`) scales inline vs fan-out, exposes `--model` with cost tradeoff, sets an advisory time budget, and requires disproof with `file:line` citations. Not yet measured. |
| `negative-css-layout` | A plain CSS grid layout question fires no skill and answers directly. Not yet measured. |
