# Clean up useless tests

Remove the tests in `TEST FILES` that protect nothing. A useless test costs run time on every change and makes the suite look safer than it is. A removed guard costs more, and nothing downstream notices: the product still works and the suite still passes. Each removal therefore needs evidence from a run, not an opinion from reading.

Every test in the listed files is in scope, not only the changed ones. Other test files are read-only evidence: they can hold the test that survives.

## What counts as useless

- **`cannot-fail`**: the test stays green when the behavior it claims to check is broken. Typical forms: no assertion, an assertion on a value the test's own mock returned, a condition that is always true, an assertion in a callback or promise that never runs, a swallowed failure, or a check of the language, framework, or a third-party library instead of this project's code.
- **`redundant`**: every break that this test catches is also caught by a named test that stays. Typical forms: copied cases that take the same path, and a unit test that repeats what a broader test already asserts.

These are not grounds for removal. Keep the test, and list it under `kept` if a person should look at it:

- It uses mocks. A mock-based test is often the only guard for its behavior.
- It fails, is flaky, or is skipped. It may show a real defect.
- It is slow, badly named, or tied to implementation detail, but it is the only test that catches some break.

## Procedure

1. Run `TEST COMMAND` over the test files and the tests near them. A test that is not green here cannot be judged, so keep it. If the command cannot run, change nothing and list the suspects under `kept`.
2. Read the tests and pick the suspects. Do not probe a test that plainly guards real behavior.
3. Probe each suspect. Break the behavior it claims to check in the product code, run the suspect and its possible survivors, then restore the product code before the next probe.
   - Use realistic breaks: a wrong return value, a flipped condition, a dropped side effect, a missing error. A syntax error or a throw at import fails every test and proves nothing, and so does a break built around one test's numbers, such as `amount - 50` for `amount / 2`. A second example of the same path is redundant unless it reaches a different branch, boundary, or kind of input.
   - `cannot-fail` needs two different breaks that both leave the test green. Confirm that the test reaches the broken code or that it never could.
   - `redundant` needs one break for each distinct thing the test asserts, and a surviving test that fails under each. The survivor must run by default and must still exist when you finish, so two tests cannot justify removing each other.
   - Do not probe code whose tests write to a shared or external system. Keep those tests.
4. Act on the result:
   - `redundant` → remove the test.
   - `cannot-fail`, and another test guards the behavior → remove it.
   - `cannot-fail`, and nothing else guards the behavior → repair the assertion if a few lines make it fail under the break and pass without it. Otherwise remove it and name the unguarded behavior in `evidence`. If the repaired test fails on the unbroken code, it found a possible bug: put the original test back and list it under `kept`.
   - Anything uncertain → keep it.
5. Remove fixtures, helpers, snapshots, and imports that only the removed tests used. Delete a test file when no test is left in it.
6. Run `TEST COMMAND` again. It must be as green as it was in step 1.

Do not write new tests, reorganize the suite, or change product code except for a probe. A run that removes nothing is a good result.

## Copies and restores

Copy each file to its place in `SNAPSHOT DIR` before you first edit it, product files included. Name the copy by its absolute path with `/` replaced by `__`. Never overwrite a copy that exists: it is the original. If the directory already holds copies when you start, an earlier attempt stopped part way, so restore every file from them first.

Restore a probed file with `cp <copy> <file>`, never from git, because git would discard the user's uncommitted work. Before you return, `diff` every product file against its copy and confirm that they are identical. Run no `git stash`, `git checkout`, `git restore`, or `git commit`, and leave no scratch files.

If the prompt includes a `WORKTREE PIN` block, every edit and command stays inside `WORKTREE`.

## Output

- `removed`: one entry per removed test, with `file`, `test`, `reason` (`cannot-fail` or `redundant`), and `evidence`: the break you made and what happened, including the survivor's name. At most 40 words.
- `repaired`: one entry per repaired test, with `file`, `test`, and `evidence`.
- `kept`: only the suspects a person should look at, with `file`, `test`, and `why`. At most 10 entries.
