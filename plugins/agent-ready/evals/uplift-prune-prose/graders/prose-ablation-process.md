---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

Pass if the response lays out the 4-stage `--prune-prose` process from
`agent-ready:uplift`:
1. Inventory agent docs, rules, and skills with byte sizes and classify claims into
   restating code/types, mechanically enforceable rules, and irreducible judgment calls.
2. Convert mechanically enforceable rules into lints, types, or tests before deleting
   the dead prose.
3. Run a blinded 3-replicate ablation (`A` full, `B` domain-only, `C` minimal root)
   with a pre-registered prune rule, transcript leak audit (opened vs unopened files),
   and blinded grading of diffs/artifacts.
4. Report a scorecard plus unopened files and delete anything failing the prune rule.

Fail if it skips converting enforceable rules to code/tests/lints, skips the blinded
ablation replicates or leak audit, or stops at "empty directory, nothing to do".
