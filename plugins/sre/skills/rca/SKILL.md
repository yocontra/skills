---
name: rca
effort: medium
description: Use to author a post-incident review (PIR), postmortem, or root cause analysis (RCA) by pulling incident data, drafting with marked assumptions, and filing CAs; also create or audit onboarding-first, anti-drift service runbooks (every link masked, never raw URLs). Writes Markdown into the repo by default. Live PagerDuty/Sentry/Splunk ops → sre:ops.
---

$ARGUMENTS

# Incident Docs: RCA / PIR & Service Runbooks

- **RCA / PIR authoring (default):** gather incident evidence, draft the full Markdown PIR, file weeded corrective actions (CAs), and batch open questions at the end. **The CAs are the point** — everything else supports them. Canonical structure, field definitions, link formatting, contributing factors, and anti-patterns live in [rca-template.md](references/rca-template.md).
- **Runbook create / restructure / audit:** follow [runbook-anti-drift.md](references/runbook-anti-drift.md) (13-section onboarding-first order, link-don't-copy anti-drift, Alert Sources table with `Configured In` + `How to Change`, masked links + `curl` audit, repo cross-verification, real-PIR playbooks, real stack inference). Write to `docs/runbook.md` (or `docs/runbooks/<service>.md` if `docs/runbooks/` exists, or the existing path); ask open confirmation questions in one batch at the end and remove any scratch dir.

For live queries or changes in PagerDuty, Sentry, or Splunk, use `sre:ops`.

---

## Output mode (RCA / PIR)

- **File:** `docs/rca/<YYYY-MM-DD>-<slug>.md` if `docs/rca/` exists, else `RCA-<YYYY-MM-DD>-<slug>.md` at repo root. `<slug>` is kebab-case of the short title; title is `<YYYY-MM-DD> <Team> RCA -- <short title> (<Root Cause>)`.
- **Doc tool (optional):** if the user names Confluence, Google Docs, Notion, etc., publish there once at the end (many doc tools retain every revision; strip non-ASCII punctuation if mangled). The repo Markdown file stays the source of truth.

---

## Pre-RCA: gather data before drafting

Pull hard data before drafting and never ask for what a source can answer. Check installed CLIs (`command -v pd gh glab sentry-cli kubectl`; filing CAs on GitHub needs `gh`: `brew install gh`, or cli.github.com on Linux), MCP tools (chat, docs, trackers), and repo files (alert rules, SDKs, CI, `docs/rca/`, runbooks).

The first three rows are required on every PIR and come before the draft — even when the user names only an incident ID, pull its chat channel and prior PIRs yourself (find the channel from the incident record or channel search). Run the rest in parallel where available:

| Source | How (use whichever the team has) | What you get |
|--------|----------------------------------|--------------|
| Incident record | PagerDuty (`sre:ops`: `pd rest get -e /incidents/<id>`, `pd incident log -i <id>`), Opsgenie, incident.io, FireHydrant, or tracker issue | Open/ack/resolve timestamps, responders, notes |
| Incident chat channel | Slack or Teams MCP tool (channel history for the window) | Who saw what when, mitigations, decisions |
| Prior PIRs | `ls docs/rca/ docs/postmortems/ 2>/dev/null`, `grep -ril '<service>' docs/`, or doc-tool search | Repeat causes, unclosed prior CAs |
| Alerts | `pd incident alerts -i <id>`, `pd rest fetch -e /incidents ... --limit 50`, or alerting history | Alarm fire times, source, thresholds |
| Deploys | `gh run list --workflow <deploy> --limit 20 --json createdAt,conclusion,headSha`, `glab ci list`, `helm history <release> --max 10` | Deploy start/finish, triggering commit |
| Logs and metrics | Splunk (`sre:ops`), Loki, CloudWatch, Datadog, Prometheus over the impact window only, aggregated with `stats`/`count` | Error counts, signatures, missing telemetry |
| Errors and traces | Sentry (`sre:ops`), Honeycomb, or Jaeger for the window | Affected users, failing span or release |
| Git & issues | `git tag -l 'v*' --sort=-creatordate \| head -20`, `git log --pretty='%h %ai %s' <range>`, `gh issue list --search '<topic>' --state all --limit 20` | Release times, commits, existing issues |
| Runbook | Read from repo | Playbook gaps to convert into CAs |

If a source is unreachable (no token or network), keep drafting: mark missing data `TBD (needs <source>)` and put links for the user in the closing question batch. Every query is bounded to the incident window and aggregated. If an incident tool already generated a summary, augment it (pulling any captured Time-To metrics) unless asked for a fresh doc.

---

## Drafting order

Draft every section in order without waiting for answers between sections. Mark missing facts `TBD` or **Assumption:** (with basis) and add them to the closing batch. With no reachable sources, still write the full skeleton and invent nothing. Section headings come from the template: Root Cause fills *What Broke*, Recurrence fills *Why this is the Nth occurrence*, and Remediation fills *Fixes Deployed*. Render every commit SHA, PR/MR number, and issue as a clickable link per [rca-template.md](references/rca-template.md#linking-commits-prs-and-issues) (derive `<repo-web-url>` from `git remote get-url origin`).

1. **Identity** — Title, date, team, tracking issue (`TBD` until filed), incident ID/URL, Authors, Presenters, Reviewers.
2. **Categorical fields** — Pick Severity, Detection method, Impact type, and Avoidable per [rca-template.md](references/rca-template.md#field-definitions) (mark thin evidence as an assumption; `Yes`/`Partially` avoidable must yield a CA).
3. **Impact** — One-line summary, start/end, quantified scope. Quantify data/request loss from logs when available; if access logs aren't shipped, file that telemetry gap as a CA.
4. **Timeline** — Normalize causal and response events into one table in UTC (plus team-local in parens for daytime entries). **Bold** the impact-start and impact-end rows.
5. **Time-To Metrics** — Detect (user and alarm), Engage, Diagnose, Mitigate. Anchor TTD to impact-start (not deploy-start) for load-dependent bugs (`~12 min from impact-start, ~9h from deploy-time`). Flag if a human signal beat the alarm.
6. **Detection** — Ordered signals with quoted log/alarm signatures, plus a `Gap → Implication` table (telemetry silenced by crash, unpaged LB metrics, missing logs/synthetic probes, signal masking, heavy release). Each gap must map to a CA.
7. **Root Cause** — What failed, why that caused the outcome, why it wasn't caught earlier, plus contributing factors (see [rca-template.md](references/rca-template.md#common-contributing-factors-to-look-for)). For ambiguous incidents without an obvious single cause, test two independent hypotheses against logs, deploys, and metrics before settling on one narrative. Mark inferred links and check for "one root cause, two failure surfaces" (exposed latent bugs).
8. **Why rollback was not selected** *(if applicable)* — State the concrete reason (coupled downstream state, lossy migration, undocumented kill switch → CA) without claiming more than the evidence supports. Record mid-incident hotfixes here, not as forward CAs.
9. **Recurrence** *(if applicable)* — Render `Date | Issue / PR | Failure` table and turn the missed process/upstream/lint defense into a CA.
10. **Remediation** — Immediate mitigation and long-term fix in one sentence each with linked commits (**the commit diff is the design**).
11. **Stakeholder Notification** — Who was notified and status-page updates, or `N/A`.
12. **Previous / Related Incidents** — Links (omit if covered in Recurrence).
13. **What Went Well** — 1–2 concrete factual bullets (e.g., reusable guard), or omit; don't pad.
14. **Corrective Actions** — Discrete sprint-sized deliverables, grouped into P1 / P2 / P3 tables (`Detect` / `Mitigate` / `Prevent`). Before filing, weed overlaps and drop non-CAs (naming each dropped/merged item in the report):
    - Incident close-out checklists ("verify 24h zero recurrence")
    - Courtesy issues against a dependency being removed
    - Redundant detection paths (lint + test + canary for the same mode → pick the cheapest)
    - Cultural advice with no concrete deliverable
    - Retroactive curiosity blocked on missing telemetry (record as blocked or drop)
    - Mid-incident hotfixes already landed
    - Over-specific runbook playbooks ("Glibc Abort") — generalize or drop
15. **Status** — Set `Draft`.

---

## Voice and conciseness

Write like a ledger, not a trip report: neutral causal voice ("rev 199 was deployed", never "I/we"), no editorializing adverbs (`unfortunately`, `obviously`, `simply`, `surprisingly`), no narrative clichés ("the saga", "under fire", "lessons:"), and no prose conclusion duplicating the CA section. Reference internal utilities, env vars, and test files by name instead of walking through their implementation or listing test assertions; if a clause can be cut without losing a fact, timestamp, path, or action, cut it. See the anti-patterns table in [rca-template.md](references/rca-template.md#anti-patterns).

---

## Closing the loop: file issues, publish, clean up

1. **Search existing issues first:** `gh issue list --search '<topic-keywords>' --state all --limit 20 --json number,title,state` (or Jira/Linear/GitLab CLI/MCP). Reuse existing issues (`REUSE`) rather than duplicating.
2. **Draft issue bodies in a scratch dir** (not the repo; no `trap ... EXIT` because each Bash call ends its shell):
   ```bash
   RCA_TMP=$(mktemp -d "${TMPDIR:-/tmp}/rca-issues.XXXXXX")
   echo "RCA_TMP=$RCA_TMP"
   ```
   Put Summary, Action, Context, and References in `$RCA_TMP/i0.md`, `i1.md`, ... File in the same run without waiting on closing questions.
3. **File parent first, capture its number/URL, then file child CAs:**
   ```bash
   gh issue create --title "<title>" --body-file "$RCA_TMP/i0.md" --label incident
   ```
   Use only existing labels (`gh label list --limit 100`); skip missing labels and report them.
4. **Write issue links back** into the RCA (`Tracking issue` + each CA row) and mirror to the doc tool if published.
5. **Incident close-out & cleanup:** leave the incident open unless asked to resolve it; link the RCA on the incident record and parent issue; remind the user once to hold the review (~5 business days) and transition `Status` to `Complete`; remove `$RCA_TMP` and query scratch files (`rm -rf "$RCA_TMP"`). Ask open questions once in one numbered batch at the end.

## Exit checklist

- [ ] Deliverable written to repo Markdown (`docs/rca/<date>-<slug>.md` or `docs/runbook.md` / user path) with commits, PRs, and issues linked (or links masked for runbooks)
- [ ] No invented times, names, or numbers; gaps marked `TBD` / assumptions marked; open questions in one batch at the end
- [ ] For RCAs: weeded CA issues filed or reused and linked back; incident not resolved unasked; `$RCA_TMP` removed
- [ ] Report lists file path, filed/reused issues, posted notes, and any dropped/merged CAs
