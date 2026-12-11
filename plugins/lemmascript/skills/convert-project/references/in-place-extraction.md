# Extracting pure decisions in place

Most application code mixes a decision (is this allowed, how much does it cost, which item wins) with I/O (database reads, clocks, randomness, logging). LemmaScript proves the decision only.

## Mixed files

Put `//@ verify` above each function to prove. Once any function in a file has it, lsc extracts only the marked functions, so the async and I/O code beside them needs no change.

## Tangled functions

When the decision lives inside an async function:

1. Move the decision into a plain function in the same file, taking every value it reads as a parameter (settings, counts, epoch-ms times, the random roll as an integer).
2. Call it from the original place, so behavior is identical and the existing tests still cover it.
3. Prove the new function. Keep its name close to what it decides.

Do not create new modules, `core/` folders or barrels for this. A new file is justified only when a file ends up mostly pure and the repo's conventions already split that way.

## Cross-file calls

A call into another file becomes an axiom. In lsc 0.6.18 it carries the callee's contract only when the callee is a `function` declaration; a `const` arrow callee arrives with no contract. When the caller's proof needs it, restate the contract in the caller with `//@ extern name` above a `declare function` stub, and note in the PR that the stub must change with the callee. Imported constants are not resolved either, so pass them in as parameters.
