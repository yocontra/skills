# Source vulnerability audit

Adversarial vulnerability research on source code and local dependencies. Everything here reads source or runs local offline scanners. Nothing runs against a live system. State at the top of every hunter, skeptic, referee, and PoC prompt that this is authorized, defensive work on code the user owns or is authorized to test.

| Role | Goal |
|---|---|
| **Hunter** (`finder` in some prompts) | Find real, exploitable vulnerabilities, each with a traced path from input to impact |
| **Skeptic** (`disprover` in some prompts) | Verify or refute each finding against the code |
| **Referee** | Read the code independently and give the final verdict: `EXPLOITABLE`, `CONDITIONAL`, or `NOT_EXPLOITABLE` |

Shared conventions live in [agent-protocol.md](../../../shared/agent-protocol.md): path choice, modes, fix-mode safeguards, cost knobs, findings format, and exit checklist. Agent prompts live in [`workflows/security/prompts/`](../../../workflows/security/prompts/): [recon](../../../workflows/security/prompts/recon.md), [hunter](../../../workflows/security/prompts/hunter.md), [dedup](../../../workflows/security/prompts/dedup.md), [skeptic](../../../workflows/security/prompts/skeptic.md), [referee](../../../workflows/security/prompts/referee.md), [poc](../../../workflows/security/prompts/poc.md), and [fix](../../../workflows/security/prompts/fix.md).

## What counts

- **No hypotheticals.** Every finding traces attacker-controlled input to its impact.
- **Adversarial verification.** No finding enters the report until it survives a skeptic and a referee.
- **Read, don't grep.** Scanner hits are leads for hunters to confirm in code, not findings on their own.
- **CVEs come from offline tools.** [recon.md](../../../workflows/security/prompts/recon.md) lists the public scanners and exact offline commands: `osv-scanner` (`--offline`), `gitleaks`, `semgrep` (`--metrics=off`, never `--config auto`), `trivy` (`--offline-scan`), and per-language tools (`bandit`, `gosec`, `brakeman`, `cargo-audit --no-fetch`). `osv-scanner` is required: if the binary or its offline database is missing, recon [sets it up](../../../workflows/security/prompts/recon.md#set-up-osv-scanner) and runs the scan. Run the others only if they are installed. Do not query a remote vulnerability API live, because per-package lookups disclose the project's package and version inventory. Record a coverage gap for dependency CVEs only when setup was tried and failed, or the user ruled it out. A CVE recalled only from training data is marked `training-data-only` and downgraded to `CONDITIONAL` by the engine.
- **Say what was skipped.** List every scanner as ran or skipped with its reason under Coverage Gaps. Apart from `osv-scanner`, do not install a tool unless the user asks; name the install command in the report instead (`brew install gitleaks semgrep trivy gosec`, `uv tool install bandit`, `gem install brakeman`, `cargo install cargo-audit`).

## Run

1. **Path.** Choose inline, workflow, or prose pipeline from [the path table](../../../shared/agent-protocol.md#choose-the-path). A target of 1–3 small files runs inline with no agents; recon and scanners still run.
2. **Temp dir.** Create `AUDIT_DIR=$(mktemp -d "${TMPDIR:-/tmp}/audit-security.XXXXXX")` on every path so scanner output stays outside the project. Pass the literal path to recon.
3. **Scope.** If the user named files or a module, collect them with `Glob` and set `scope.constrained: true`. Otherwise pass the project root. At 300+ files, the config runs a triage pass, then deep-reads only high-risk files.
4. **Mode.** Default is report-only. For `--fix` or `--forever`, apply the [fix-mode safeguards](../../../shared/agent-protocol.md#fix-mode-safeguards) first. Fix agents do not write or run exploit code.
5. **PoC sketches** are opt-in. Set `args.pocPhase: true` only when the user explicitly asks for proof-of-concept exploits. Sketches are text in the report; nothing is written to disk and nothing is executed (execution is a human decision). If the PoC agent declines or ends with `stop_reason: "refusal"`, report `PoC declined: <reason>` and keep the confirmed findings. Do not reword and retry the request.
6. **Budget and knobs.** State the budget and set `args.effort` or `args.model` if needed ([Before launch](../../../shared/agent-protocol.md#before-launch)).
7. **Launch** (workflow path). Read `${CLAUDE_PLUGIN_ROOT}/workflows/security/audit.config.json`, merge `scope`, mode flags, and `pocPhase`, and run:

   ```
   Workflow({
     scriptPath: "${CLAUDE_PLUGIN_ROOT}/workflows/security/audit.js",
     args: { ...<merged config>, promptsDir: "${CLAUDE_PLUGIN_ROOT}/workflows/security/prompts" }
   })
   ```

   Pass `scratchDir: "<literal $AUDIT_DIR>"` so recon writes scanner output there. If `${CLAUDE_PLUGIN_ROOT}` does not expand inside `scriptPath`, resolve it with `echo "${CLAUDE_PLUGIN_ROOT}"`. If the `Workflow` tool is missing or disabled, use the [prose pipeline](../../../shared/prose-pipeline.md) and run recon yourself.
8. **Report.** Print the returned block verbatim using `VULN-NNN` for source findings and `DEP-NNN` for dependency findings:

   ```
   - [VULN-001] SEVERITY: Critical | FILE: api/search.py:45 | CLASS: SQL injection | CONFIDENCE: source-analysis | TITLE: raw query from q param | FIX: parameterize the query
   - [DEP-001] SEVERITY: High | FILE: web/render.js:12 | CLASS: prototype pollution | CONFIDENCE: tool-verified | CVE: CVE-YYYY-NNNNN | TITLE: vulnerable merge helper | FIX: upgrade to the fixed version
   ```

9. **Exit checklist.** Work through the [exit checklist](../../../shared/agent-protocol.md#exit-checklist). The final `rm -rf "$AUDIT_DIR"` removes scanner output, which can contain redacted secret locations.

## Done when

The verdict block (`CLEAN` or `ISSUES_FOUND`) is printed with the scanner coverage line, every exit-checklist item is closed, and no hunter, skeptic, referee, PoC, or fix agent is still running. In forever mode, the run stops when a cycle comes back clean, stalls, or hits 10 cycles.
