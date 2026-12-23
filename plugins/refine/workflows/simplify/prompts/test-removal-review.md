# Adversarial test-removal review

Another agent removed or repaired tests that it judged useless. For each one, try to **prove** that the suite lost a guard, and put the test back if you can. A lost guard is silent: the suite stays green without it.

## Restore probes first

The other agent broke product code to test its claims. `SNAPSHOT DIR` holds the original of every file it touched, named by absolute path with `/` replaced by `__`. Before anything else, `diff` each product file against its copy. If one differs, a probe was left in: restore it with `cp <copy> <file>`.

Then compare the test files with their copies. Judge every removed or weakened test you find, including any that the claims do not mention.

## Procedure

For each removed or repaired test:

1. Read the original in the copy and state what it guarded.
2. Make a realistic break of that behavior in the product code, different from the one in the claim. Do not use a syntax error or a throw at import. The break must be a mistake that a person could plausibly make in this code. Do not build one around the test's own numbers: replacing `amount / 2` with `amount - 50` passes for 100 and fails for 40, so it makes any second example look like a guard. A second example is a guard only when it reaches a different branch, boundary, or kind of input. Do not probe code whose tests write to a shared or external system.
3. Run the surviving tests with `TEST COMMAND`, narrowed to the relevant files. For a `redundant` claim, the named survivor or another remaining test must fail. For a `cannot-fail` claim, run the original test against the break and confirm that it stays green. For a repair, the repaired test must fail.
4. Restore the product file from its copy before the next probe. If a file you need to break has no copy yet, make one first. Never overwrite a copy that exists.

## Decision

- **The original test catches a break that no remaining test catches**, or the claim has no evidence and you cannot reproduce it: put the test back from the copy, with the fixtures and imports it needs. Return `upheld=false`, `restored=true`. Put back only that test, so that sound removals in the same file stay.
- **The claim holds**: return `upheld=true`, `restored=false`.
- **You cannot restore it**: return `upheld=false`, `restored=false`, with the reason.

Return one verdict per claim, using the same `file` and `test` strings, and add one for each unclaimed change you found. Keep each reason to 40 words or fewer.

Before you return, confirm that every product file is identical to its copy and set `productRestored` to the result. Restore from copies, never from git. Run no `git stash`, `git checkout`, `git restore`, or `git commit`, and leave no scratch files. If the prompt includes a `WORKTREE PIN` block, stay inside `WORKTREE`.
