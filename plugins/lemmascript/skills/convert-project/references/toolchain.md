# Toolchain

Use [Bayleaf](https://github.com/ontospace/bayleaf) (a pure-Rust Dafny drop-in with bundled Z3) as the default solver. No `.NET` SDK is required. Check the installed `lsc` and `bayleaf` versions against these notes before relying on them.

## Install

- `lemmascript` is an npm package whose `lsc` binary is a Node script (`engines.node >= 18`). Add it and `@ontoapp/bayleaf` (`>= 0.8.0`) as `devDependencies` pinned to exact versions, never `npm install -g`, so CI and every developer run the same checker and solver.
- **Bayleaf via package manager (default solver):** `@ontoapp/bayleaf` (`>= 0.8.0`) exposes both `bayleaf` and `dafny` in `node_modules/.bin/`. On each run it resolves the solver in order: `BAYLEAF_PATH` -> cached native binary in `BAYLEAF_CACHE_DIR` (default `~/.cache/bayleaf`) -> native `bayleaf` on `PATH` -> first-run SHA-256-verified download from GitHub Releases -> automatic WASM fallback. Set `BAYLEAF_MODE=wasm` to force WASM or `BAYLEAF_NO_DOWNLOAD=1` to disable network downloads. Do not let `.NET Dafny` shadow `node_modules/.bin/dafny` locally while CI runs Bayleaf, because Z3 versions and behavior differ.
- **Air-gapped / strict digest alternative:** if runners cannot reach GitHub Releases on first run, download the pinned platform tarball (`bayleaf-<target>.tar.gz`) from `https://github.com/ontospace/bayleaf/releases`, verify its SHA-256 digest, extract the `bayleaf` binary, and symlink `ln -sf bayleaf <bin>/dafny` ahead of any system `dafny` on `PATH` (or pass `BAYLEAF_PATH`).
- **Verify the binary by digest, not `--version`:** `bayleaf --version` prints the compatible Dafny version string (identical across releases such as `0.6.0` and `0.6.1`). Check `bayleaf`'s binary SHA-256 digest or verify `dafny --help` mentions `bayleaf` when asserting the solver.
- **Structured output:** for machine-readable per-condition results, spans, and counterexamples, run `bayleaf verify --extract-counterexample --log-format 'json;LogFileName=-' <file.dfy>`.
- **Optional standalone `z3` (for WASM):** Bayleaf links Z3 internally and ships no standalone `z3` executable. If a project also runs `@ontoapp/bayleaf/wasm`, extract a matching `z3` from the Z3 Python wheel (`z3_solver-*.whl`), which links against an older `glibc` than the Linux `x64` release zip.
- **Legacy `.NET Dafny` fallback (only when required):** install `.NET 8` and unpack the pinned GitHub release zip (`dafny-<v>-<arch>-<os>.zip`) rather than Homebrew's formula, which calls the system Z3 instead of the bundled solver.
- `lemmascript-guard` needs Node 22 or newer. `lemmascript-seal` and `lemmascript-skills` are clone-only. `lemmascript-quint` needs the `quint` CLI.

## Runtimes other than npm

- **Bun:** run `lsc` with `bun --bun` (or set `[run] bun = true` in `bunfig.toml`) if the repo forbids Node. `lsc` 0.6.20 runs cleanly under Bun 1.4.
- **Lockfile without installing:** `bun install --lockfile-only` (or `npm install --package-lock-only`) updates the lockfile without writing to a `node_modules` that other worktrees may share through symlinks.
- **Shared `node_modules` across worktrees:** `node_modules/.bin` is often a symlink into the main checkout. Replace it with a real directory of per-entry symlinks before adding `lsc`, or the link lands in the main checkout.

## CI

Write one job using the repo's own dependency setup, an optional `~/.cache/bayleaf` cache for the downloaded native binary, and `<pm> run verify`. Package-manager scripts put `node_modules/.bin` first on `PATH`, so `lsc check --backend=dafny` runs the `@ontoapp/bayleaf` `dafny` shim automatically:

```yaml
- run: bun install --frozen-lockfile
- name: Cache Bayleaf native binary
  uses: actions/cache@v4
  with:
    path: ~/.cache/bayleaf
    key: ${{ runner.os }}-${{ runner.arch }}-bayleaf-${{ hashFiles('package.json') }}
    restore-keys: |
      ${{ runner.os }}-${{ runner.arch }}-bayleaf-
- run: bun run verify
```

Air-gapped runners or strict per-runner tarball pinning can still use a composite action (see [ci-and-scaling.md](ci-and-scaling.md)). Avoid the upstream reusable workflow (`midspiral/LemmaScript/.github/workflows/verify.yml`) unless the repo uses npm and `.NET Dafny`. Once a suite grows past roughly `30–100` files, switch to the sharded, cached, mutation-checked pipeline in [ci-and-scaling.md](ci-and-scaling.md).

`lsc check` with no file argument verifies every line of `LemmaScript-files.txt` (`path [timeout] [extra dafny flags]`). Generated files are rebuilt from source on every run, so there is no stale-artifact check to add when nothing generated is committed.

## Config

`lemmascript.json` is found like `tsconfig.json`, from the nearest ancestor. Useful keys: `proof-dir` (moves all Dafny artifacts out of the source tree; the source must sit below the config file), `run-log` (default `true`, writes `.lemmascript/runs.jsonl`; set `LSC_RUN_LOG=false` in parallel workers), `unread-annotations` (`warn` by default; `error` turns placement mistakes into failures), `string-semantics`, `dafny-library`, `extern-default`, `safe-slice`. `lsc config <file>` prints the effective options and artifact directory.
