# Service Runbooks — Onboarding-First & Anti-Drift Guide

Use this when creating, restructuring, or auditing a production service runbook.

**Output path:** `docs/runbook.md` (or `docs/runbooks/<service>.md` if `docs/runbooks/` exists, or the existing file path when auditing/restructuring). Repo Markdown is the source of truth; publish to a wiki/doc tool only when requested.

## Onboarding-first section order

Lead with orientation and access so a new on-call engineer can act in 60 seconds:

1. **Overview & Quick Links** — one-paragraph summary, owner, last-audited date, SLA, masked Quick Links table, and `/health` `curl` commands.
2. **Onboarding Checklist** — system access (paging, logs, errors, metrics/traces, K8s), SSO groups, Slack channels, local setup & kube context.
3. **Architecture Overview** — dependency tree, resilience behaviors, and a `Service Down → Impact` cascading failure table.
4. **Infrastructure Reference** — clusters/namespaces, DB hosts, integration support channels, DB/infra procedures.
5. **On-Call Schedule & Expectations** — masked link to PagerDuty schedule (never paste a rotation table), hours, daily/weekly duties.
6. **Alert Sources & Configuration** — anti-drift inventory (one row per alert, not per tool) + K8s probe time-to-restart calculations.
7. **Alert Triage & Response** — generic first-5-minutes steps, severity SLAs, per-alert triage.
8. **Troubleshooting Playbooks** — distilled from real incidents (tracker, PIRs, Sentry, Slack), never hypotheticals: `Symptoms → Likely cause → Investigation → Resolution`.
9. **Incident Management & Communication** — channel routing table, incident declaration steps, user status-page updates.
10. **Escalation Paths** — PagerDuty auto-escalation, human `@` mentions, partner support channels.
11. **Release & Deployment** — cadence, QA, release commands, deadline rules, post-release checks, rollback matrix.
12. **Tooling** — CLI tools and skills (`sre:ops`, `sre:rca`) with example invocations.
13. **Alert Misses** — link to the tracking doc; missed pages get dedicated fix time.

## Anti-drift rules

- **Link, don't copy.** Link to PagerDuty schedules, alert rule files, CI pipelines, and SSO groups instead of pasting tables or thresholds inline.
- **Alert Sources table (`Configured In` + `How to Change`).** Every alert row names the exact system of record and change path — never a bare `[where]` placeholder:

  | Alert | Source | Configured In | How to Change | Action |
  |-------|--------|---------------|---------------|--------|
  | API error rate > 5% | Honeycomb | [Trigger "api-error-rate"](https://ui.honeycomb.io/...) | Honeycomb UI → Triggers | Check SRE board |
  | Pod restart loop | Kubernetes | Probe in `chart/templates/api-deployment.yaml`; thresholds in `chart/values.yaml` | PR to Helm chart | `kubectl get events`, check logs |
  | p99 latency > 2s | Prometheus | `PrometheusRule` `api-latency` in `deploy/alerts.yaml` | PR to alerts file | Check latency dashboard |

- **Mask every link.** Use `[Descriptive Text](url)` in prose and tables; never leave raw URLs outside command code blocks. Audit masked links with `curl`:

  ```bash
  grep -oE '\]\(https?://[^) ]+\)' docs/runbook.md | sed -E 's/^\]\(|\)$//g' | sort -u |
  while read -r url; do
    code=$(curl -s -o /dev/null -m 10 -L -w "%{http_code}" "$url")
    [ "$code" = 200 ] || echo "$code $url"
  done
  ```

- **Cross-verify against the repo and infer the real stack.** Grep for `/health`, `/ready`, `/live`, K8s/Helm/Terraform configs, `*rules*.y*ml`, telemetry SDKs, and CI configs. Never ship `[PAGING TOOL]` placeholders; infer the real stack from the repo, or default to PagerDuty, Honeycomb/Prometheus, Sentry, and Splunk (`sre:ops`) and list items to confirm in one batch at the end.
- **Review cadence & PIR loop.** Include weekly (fired undocumented alerts), monthly (link check), and quarterly (alert config vs. runbook table) checks, and update the runbook before closing every PIR.
