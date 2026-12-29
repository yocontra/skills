# Toolchain

Facts for lsc 0.6.x and Dafny 4.11.0. Check the installed `lsc` against these before relying on them.

## Install

- `lemmascript` is an npm package whose `lsc` binary is a Node script (`engines.node >= 18`). Add it as a `devDependency` pinned to an exact version, never `npm install -g`, so CI and every developer run the same checker.
- Dafny needs .NET 8 (on macOS, `brew install dotnet@8`, then put `$(brew --prefix dotnet@8)/bin` on `PATH`; the formula is keg-only). Install Dafny from the GitHub release zip for the pinned version (`dafny-<v>-<arch>-<os>.zip`), not from a package manager. The zip bundles the Z3 that `dafny-lang/setup-dafny-action` installs in CI (Z3 4.12.1 for Dafny 4.11.0). Homebrew's `dafny` formula runs the system Z3 (see `z3 --version`), which is newer, and proofs that pass under it can fail in CI. In CI, `actions/setup-dotnet` with `8.0.x`, then `dafny-lang/setup-dafny-action@v1` with `dafny-version`.
- `lemmascript-guard` needs Node 22 or newer. `lemmascript-seal` and `lemmascript-skills` are clone-only. `lemmascript-quint` needs the `quint` CLI.

## Runtimes other than npm

- **Bun:** run `lsc` with `bun --bun` (or set `[run] bun = true` in `bunfig.toml`) if the repo forbids Node. lsc 0.6.18 works under Bun 1.4.
- **Lockfile without installing:** `bun install --lockfile-only` (or `npm install --package-lock-only`) updates the lockfile without writing to a `node_modules` that other worktrees may share through symlinks.
- **Shared `node_modules` across worktrees:** `node_modules/.bin` is often a symlink into the main checkout. Replace it with a real directory of per-entry symlinks before adding `lsc`, or the link lands in the main checkout.

## CI

The upstream reusable workflow (`midspiral/LemmaScript/.github/workflows/verify.yml`) runs `actions/setup-node` and `npm ci` in the caller repo, then clones LemmaScript at `ls-ref` (default `main`). Use it only in an npm repo, and pin both `@<tag>` and `ls-ref`. In any other repo, write one job with the repo's own dependency setup plus the .NET and Dafny steps above, ending in `<pm> run verify`. Reuse the repo's sparse checkout pattern if its other jobs have one.

`lsc check` with no file argument verifies every line of `LemmaScript-files.txt` (`path [timeout] [extra dafny flags]`). Generated files are rebuilt from source on every run, so there is no stale-artifact check to add when nothing generated is committed.

## Config

`lemmascript.json` is found like `tsconfig.json`, from the nearest ancestor. Useful keys: `proof-dir` (moves all Dafny artifacts out of the source tree; the source must sit below the config file), `run-log` (default `true`, writes `.lemmascript/runs.jsonl`), `unread-annotations` (`warn` by default; `error` turns placement mistakes into failures), `string-semantics`, `dafny-library`, `extern-default`, `safe-slice`. `lsc config <file>` prints the effective options and artifact directory.
