# CI, caching, and scaling for large suites

Keep initial conversion PRs small (see the footprint rule in [SKILL.md](../SKILL.md)). Once a repository proves dozens to hundreds of modules, adopt these production patterns in a dedicated follow-up PR so CI stays fast, deterministic, and resistant to flaky or weak proofs.

## 1. Cache Bayleaf (or pin tarballs for air-gapped runners)

By default, pin `@ontoapp/bayleaf` (`>= 0.8.0`) in `devDependencies` and cache `~/.cache/bayleaf` in CI so the SHA-256-verified native binary downloads once per version and runner architecture (with automatic WASM fallback). For air-gapped runners, offline mirrors, or standalone `z3` pinning, store every solver version and digest in one file (`config/bayleaf.json`) and use a composite `setup-dafny` action:

```json
{
  "version": "0.6.1",
  "z3Version": "5.5.0",
  "builds": [
    {
      "runner": "Linux-X64",
      "host": "linux-x64",
      "asset": "bayleaf-x86_64-unknown-linux-gnu.tar.gz",
      "sha256": "<archive-sha256>",
      "binarySha256": "<binary-sha256>",
      "z3Asset": "z3_solver-5.5.0.0-py3-none-manylinux_2_27_x86_64.whl",
      "z3Sha256": "<wheel-sha256>"
    }
  ]
}
```

Include entries for every runner and developer host you support (`Linux-X64`, `Linux-ARM64`, `macOS-X64`, `macOS-ARM64`).

- **Composite `setup-dafny` action:** read the matching runner entry with `jq`, cache `${{ runner.tool_cache }}/bayleaf/<version>-z3-<z3Version>` keyed by archive digests, verify with `shasum -a 256 -c`, extract `bayleaf`, symlink `ln -sf bayleaf "$SOLVER_DIR/dafny"`, and append `$SOLVER_DIR` to `GITHUB_PATH`. Extract `z3` from the Python wheel only if you also run the WebAssembly solver.
- **Refuse `.NET Dafny` fallback locally:** in setup and verification scripts, put a symlink shim (`.cache/bayleaf-bin/dafny -> <bayleaf-bin>`) first on `PATH`, check that `realpath(dafny)` contains `bayleaf` (or `dafny --help` mentions `bayleaf`), and compare the binary digest against `binarySha256` because `bayleaf --version` prints the compatible Dafny version string rather than the Bayleaf release.

## 2. Change-scoped PR verification and sharding

Full verification stops scaling once a repo passes ~100 modules. Run a parallel verifier script (`verify-parallel.ts`) across `LemmaScript-files.txt`:

- **Scope PRs by transitive dependencies:** on `pull_request` and `merge_group`, select only listed entries touched by `git diff "$DIFF_BASE"`, files that import them (directly or transitively), entries whose line flags changed in `LemmaScript-files.txt`, or entries under a directory with a changed `lemmascript.json`.
- **Global fallback:** verify every listed entry when global proof inputs change (`lemmascript.json`, `config/bayleaf.json`, lockfile, or `patches/lemmascript*`).
- **Shard with key-stable hashing:** pass `--since "$DIFF_BASE" --shard "${{ matrix.shard }}/${{ strategy.job-total }}"` so every matrix job gets a balanced, deterministic slice.
- **Isolate parallel workers:** clear stale `.dfy` and `.dfy.gen` files before spawning `lsc`, set `LSC_RUN_LOG=false` so concurrent workers do not race on `.lemmascript/runs.jsonl`, and cap worker count via an env budget (for example `JOBS=2` on shared developer machines).
- **Full scheduled runs:** on `schedule` and `workflow_dispatch`, verify all shards in full and upload `.lemmascript` artifacts (`retention-days: 1`, `include-hidden-files: true`) for downstream seed and coverage checks.

## 3. Content-addressed proof cache (`.lemmascript-cache`)

Cache each verified module's `.dfy.gen` output by SHA-256 of:

- cache schema version,
- `lemmascript.json`,
- `node_modules/lemmascript/package.json` (exact `lsc` version),
- sorted `patches/lemmascript*` contents,
- `dafny --version` output **plus** Bayleaf `binarySha256`,
- transitive local source file digests and workspace package versions,
- entry timeout and extra flags from `LemmaScript-files.txt`.

Keep cache writes single-writer in GitHub Actions:

1. In PR jobs, use `actions/cache/restore@v4` (read-only) with a `prefix` restore-key fallback so PRs reuse cached proofs from `main` without polluting or racing the cache.
2. Add a dedicated `warm-caches` workflow triggered on `push` to `main` (and `workflow_dispatch`): probe with `lookup-only: true` first to skip work on an exact hit; on a miss, restore the prior prefix, run `--shard 1/1 --cache-dir .lemmascript-cache`, and call `actions/cache/save@v4`.
3. Prune unused cache entries only during full single-shard runs (or prune by total capacity when sharing `.lemmascript-cache` across local worktrees).

## 4. Proof-strength CI (mutations, seeds, coverage)

Passing `lsc check` proves only that the contract verifies on one seed — not that the contract catches real bugs or stays stable.

- **PR changed-line mutation check:** for each proved function whose lines differ from `PROOF_BASE`, flip one operator at a time (skipping comments), run `lsc regen --backend=dafny` (preserving per-file flags such as `--isolate-assertions`), and fail if any mutant still verifies. Record pre-existing survivors in a **shrink-only** baseline (`config/mutation-survivors.json`): `--update` removes newly killed survivors and never adds new ones.
- **Scheduled full mutation and 10-seed sweeps:** run full mutation checks across matrix shards (for example, `16` shards) and run `10`-seed sweeps over the uploaded `.lemmascript` artifacts using `bayleaf verify --boogie -randomSeed:<n>` (preserving `--standard-libraries`, `--isolate-assertions`, and `--unicode-char:false --allow-deprecation` for `javascript-utf16`).
- **Coverage and exemption policy:** enforce one repo-wide policy check (`check:ts-lemmascript`) requiring every in-scope `.ts` file to either appear sorted in `LemmaScript-files.txt` with real `//@` contracts or carry `// lemmascript-exempt(<category>): <reason>` in its first 10 lines (`ui-render`, `io-adapter`, `framework-route`, `build-script`, `test-harness`, `vendored`). Block `//@ assume` and `//@ skip` on pure logic, and cap branch complexity inside exempt adapters so rules do not hide behind exemptions.
