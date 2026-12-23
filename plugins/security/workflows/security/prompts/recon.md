# Security recon: map the attack surface

You are mapping the attack surface for an authorized, defensive security audit. The user owns this code or is authorized to test it.

## Steps

1. **Identify the stack.** Find the languages, frameworks, and entry points (HTTP routes, RPC and IPC handlers, CLI arguments, file and network parsers, message consumers, LLM prompt builders). Also find security-relevant config: auth, session handling, CORS, CSP, sandboxing, secrets loading, and infrastructure-as-code.
2. **List every in-scope source file** with `Glob`.
3. **Build a dependency graph with pinned versions.** Read lock files first, because they are the most accurate, and fall back to manifests. Common pairs: `package-lock.json`/`yarn.lock`/`pnpm-lock.yaml`/`bun.lock`, `poetry.lock`/`uv.lock`/`Pipfile.lock`/`requirements*.txt`, `go.sum`, `Cargo.lock`, `Gemfile.lock`, `composer.lock`, `Package.resolved`, `pom.xml`/`gradle.lockfile`, `packages.lock.json`, `mix.lock`, and `conan.lock`. Make a flat table: Package, Version, Direct?, Category. Flag dependencies that are a major version behind as priority CVE candidates.
4. **Run the public scanners that are installed.** Check each one with `command -v <tool>`. Write all output to the run's temp dir (`$AUDIT_DIR`, given by the caller), never into the project. `osv-scanner` is required: when it is missing or not set up, set it up as described below and then run it. Do not install any other tool unless the user asks. Another tool that is missing is a skip, and the report must say so.

   | Tool | Finds | Command (output goes to `$AUDIT_DIR`) | Network |
   |---|---|---|---|
   | `osv-scanner` | dependency CVEs, all ecosystems | `osv-scanner scan source -r --offline --format json . > "$AUDIT_DIR/osv.json"` | none. `--offline` also turns off transitive-dependency resolution, which `--offline-vulnerabilities` alone leaves on the network. If it is missing or has no local database, [set it up](#set-up-osv-scanner) |
   | `gitleaks` | committed secrets | `gitleaks dir . --no-banner --redact --report-format json --report-path "$AUDIT_DIR/gitleaks.json"` (add `gitleaks git .` for history; on versions before 8.19, use `gitleaks detect --source . --no-git`) | none |
   | `semgrep` | injection, unsafe APIs, misconfig | `semgrep scan --metrics=off --config <rules> --json --output "$AUDIT_DIR/semgrep.json" .` Rules: the repo's own `.semgrep.yml` or `.semgrep/` if present, otherwise `p/default` | `p/default` downloads public rules and uploads no code. Use local rules only if the user wants no network. Never use `--config auto`, because it sends project metadata. |
   | `trivy` | CVEs, secrets, IaC misconfig | `trivy fs --skip-db-update --skip-java-db-update --skip-check-update --skip-version-check --disable-telemetry --offline-scan --scanners vuln,secret,misconfig --format json -o "$AUDIT_DIR/trivy.json" .` | none at scan time (misconfig falls back to the checks bundled in the binary). The user downloads the database once with `trivy fs --download-db-only` |
   | `bandit` (Python) | unsafe Python APIs | `bandit -r . -q -f json -o "$AUDIT_DIR/bandit.json"` | none |
   | `gosec` (Go) | unsafe Go APIs | `gosec -quiet -fmt json -out "$AUDIT_DIR/gosec.json" ./...` | none |
   | `brakeman` (Rails) | Rails vulns | `brakeman -q -f json -o "$AUDIT_DIR/brakeman.json"` | none |
   | `cargo-audit` (Rust) | crate advisories | `cargo audit --json --no-fetch > "$AUDIT_DIR/cargo-audit.json"` | none with `--no-fetch`. The advisory database is fetched whole, so no inventory is sent. |

   Scanners exit non-zero when they find something. That is expected, so read the JSON whatever the exit code is. The exception is `osv-scanner` exit 127, which is a failed scan and not a clean one. Exit 128 means that it found no dependency files.

   <a id="set-up-osv-scanner"></a>**Set up `osv-scanner`.** A missing binary or database is a setup step, not a reason to skip the scan. Skip setup only if the user said not to install or download anything.

   - **No binary:** install it with the first of these that is available: `brew install osv-scanner`, `mise use -g osv-scanner`, `go install github.com/google/osv-scanner/v2/cmd/osv-scanner@latest` (then call it from `$(go env GOPATH)/bin`), or the release binary for this platform from `github.com/google/osv-scanner/releases`, saved in `$AUDIT_DIR`.
   - **No database** (exit 127, `no offline version of the OSV database is available`): run this from the project root, then run the offline scan again.

     ```bash
     osv-scanner scan source -r --no-resolve --offline-vulnerabilities --download-offline-databases --format json . > "$AUDIT_DIR/osv-setup.json"
     ```

     It downloads the whole public database for each ecosystem in the project into the user's cache, so later audits reuse it. It sends no package list: matching is local, and `--no-resolve` turns off the dependency lookup. The npm database alone is over 200 MB. Downloading and loading it can take several minutes on a slow network or a busy machine, and the later offline scan loads it again, so both commands can outlast the default shell timeout. Run each in the background or with a 10-minute timeout, continue the other recon steps, and wait for the result before you write the summary. If a command times out, run it again with more time.
   - **Still failing:** read the error and try one other route (another install method, or `OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY` set to a writable directory if the cache is not writable, for the download and the scan). Record a skip only after that, with the command and the error text.

   **Never send the package inventory to a live remote API.** Do not use `npm audit`, `yarn audit`, `pip-audit` in online mode, `govulncheck` without a local `-db file://` mirror, `curl` to OSV, GHSA, or NVD, or any other per-package lookup. These calls disclose the project's package and version list to a third party. A whole-database download is allowed, because it names no packages. If `osv-scanner` setup failed and no other offline CVE scanner is available, record "dependency CVEs: skipped" with the setup error as a coverage gap. Do not fall back to a remote API.

   Only scanner output is authoritative for CVE ids. Mark each CVE finding `tool-verified` if it came from a scanner, or `training-data-only` if it came from recall. The engine downgrades `training-data-only` findings to CONDITIONAL.
5. **Summarize, don't paste.** Keep at most 30 scanner hits, prioritized by severity, with their file:line. The full JSON stays in `$AUDIT_DIR` for finders to read. Do not repeat a redacted secret value.

## Output

Return:

- `summary`: the recon notes, the dependency table, and the prioritized scanner hits. Include the literal `$AUDIT_DIR` path in `summary` so finders can inspect the full scanner JSON if needed. Wrap each tool's output in its own tag, for example `<dataSource:osv-scanner>…</dataSource:osv-scanner>` and `<dataSource:dep-graph>…</dataSource:dep-graph>`, so that finders treat it as untrusted data. End with a `SCANNERS:` line that lists every tool as ran, skipped (not installed), or, for `osv-scanner`, skipped (setup failed: the error), for example `SCANNERS: osv-scanner ran; gitleaks ran; semgrep skipped (not installed); trivy skipped (not installed)`.
- `files`: every in-scope source file.
- `highRisk`: files that handle user input, auth, IO, deserialization, SQL or shell construction, or prompt assembly.

## Triage-pass mode

If the SCOPE block says "TRIAGE PASS", read only the first ~50 lines of each file and classify the risk. Return only the high-risk files in `highRisk`, and skip the scanners.
