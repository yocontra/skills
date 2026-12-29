---
name: ops
effort: low
description: On-call operations and live triage across PagerDuty (pd CLI incidents, ack, resolve, on-call), Sentry (sentry-cli and REST issues, stacktraces), and Splunk (SPL, REST API, HEC ingest, forwarders). Use for "who is on call?", "ack this page", or "search Splunk". Postmortems/RCAs/runbooks → sre:rca.
---

$ARGUMENTS

# On-call Ops (PagerDuty, Sentry, Splunk)

Route to the tool reference matching the task, and follow the shared rules below:

| Domain | Tool / Scope | Reference |
|--------|--------------|-----------|
| **PagerDuty** | Incidents, ack, resolve, notes, on-call (`pd` CLI) | [pagerduty.md](references/pagerduty.md) |
| **Sentry** | Exception grouping, stacktraces, user counts, status (`sentry-cli` + REST) | [sentry.md](references/sentry.md) |
| **Splunk SPL** | Log search, `index=` scoping, time bounds, Splunk Web links | [splunk.md](references/splunk.md) |
| **Splunk REST API** | Synchronous `/export`, async job polling + `DELETE`, indexes | [splunk-api.md](references/splunk-api.md) |
| **Splunk ingest** | HEC events, test-index hygiene, Vector, OTel, Python | [splunk-ingest.md](references/splunk-ingest.md) |
| **Splunk forwarder** | Kubernetes Universal Forwarder sidecar, ConfigMap, NetworkPolicy | [splunk-forwarder.md](references/splunk-forwarder.md) |

## Shared rules

### 1. Discover config before asking

Read existing CLI config, environment variables, and repo files (`~/.config/pagerduty-cli/config.json`, `pd auth get`, `sentry-cli info --config-status-json`, `SENTRY_DSN`, `~/.splunkrc`, `.claude/config/splunk.yaml`, Helm/OTel configs) before asking. The commands use `curl` and `jq` (`brew install jq` or the distro package); `pd` and `sentry-cli` install commands are in their references. Never write tokens into the repo or echo/log them; use `--cacert` instead of `-k` on self-signed certs. Ask only for what config and repo do not answer.

### 2. Bound every read

- **PagerDuty:** pass `--since`/`--until` and `--limit`; repeat `-s` per status (`-s triggered -s acknowledged`, never comma-joined); `pd rest get` has no `-j` (it always outputs JSON).
- **Sentry:** always pass `--max-rows` on `sentry-cli issues list` (without it, it pulls up to 500); bound API responses with `jq`. EU orgs use `https://de.sentry.io`.
- **Splunk:** always scope by `index=` first, set a time bound (`earliest=-15m` default, `earliest=-30m` max for live triage; full period for historical asks like yesterday `earliest=-1d@d latest=@d`), and end with `| head`, `| top`, or `stats`.

### 3. Write safety (act-then-report)

PagerDuty acks/resolves, Sentry status changes, and Splunk HEC events or config edits change shared state. When the request identifies the targets (e.g., "resolve all open incidents for `<service>`"), run the change in the same turn and report every ID, title, short ID, index, or marker touched. Ask only when nothing in context identifies the targets or before deleting existing resources the session did not create.

- **PagerDuty bulk resolve:** pin the exact service (`pd service list -n`), list open IDs with `-X "<exact name>"`, resolve that exact ID list (`pd incident resolve -i ...`), and never run `-m` bulk forms unasked.
- **Splunk HEC tests:** send one uniquely marked event to an existing test/scratch index (never production, never loop); note HEC returns HTTP 200 even if an index is missing on indexers.

### 4. Clean up

- Keep multi-command scratch in a `mktemp -d` directory outside the repo and remove it with `rm -rf` before finishing (`trap ... EXIT` only covers one Bash invocation).
- Resolve any test PagerDuty incident or Sentry test event (`sentry-cli send-event`) created this session.
- `DELETE /services/search/v2/jobs/<sid>` for every Splunk async search job, and delete any test index, test HEC token, or port-forward opened this session.

## Exit checklist

- [ ] Config discovered locally; every query bounded and scoped to the asked window/team
- [ ] Every write targeted only identified items and is reported with IDs/indexes/markers
- [ ] Async Splunk jobs deleted; test events/incidents/tokens/port-forwards and temp dirs removed
