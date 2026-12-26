# Categorization rules (retro mode)

Each unified event gets exactly one category. Assign it with the discrimination guide below; the sections define each category.

## Gather commands

Run bounded `--limit`/`--json` queries per discovered repo (`$REPO`), write `<dataSource:{name}>`-wrapped results to `$RUN_DIR/<agent>.json`, and return only the path.

| Agent | Bounded commands |
|-------|------------------|
| `incidents` | `gh search issues --repo "$REPO" --label "$INCIDENT_LABEL" --created ">=$WINDOW_START" --json number,title,state,labels,createdAt,closedAt,url --limit 100` (repeat for `outage`, `postmortem`, `sev*` labels; or use the named incident tool) |
| `pr-reverts` | `gh search prs --repo "$REPO" --merged --merged-at ">=$WINDOW_START" "Revert in:title" --json number,title,author,closedAt,url --limit 100` |
| `rollbacks` | `gh run list --repo "$REPO" --workflow "$DEPLOY_WF" --created ">=$WINDOW_START" --json databaseId,headSha,displayTitle,conclusion,createdAt,url --limit 100` (and `gh api "repos/$REPO/deployments?per_page=100" --jq '.[] \| {id,ref,sha,environment,created_at}'` when deployments API is used; flag runs/deployments re-shipping an earlier `headSha`/`sha`) |
| `regressions` | `gh search issues --repo "$REPO" --label regression --created ">=$WINDOW_START" --json number,title,state,labels,createdAt,closedAt,url --limit 100`; fetch milestones and follow-up state via `gh issue view <url> --json milestone,state,closedAt` |

## Outage

A *production* service was unavailable or significantly degraded for *customers* (internal or external — count both).

Requires a filed record of customer impact (any one):
- An incident at a customer-facing severity on a team service: an incident-labeled issue or a record in the named incident tool. Use the team's own severity scale; when it is unknown, assume Sev 1–2 (or P0–P1) means customer-facing.
- A status-page outage or degraded-performance entry for a team service.

A rollback or revert that cites customer impact but has no such record is a Regression (guide step 3). An internal-only incident (Sev 3 or lower) or false alarm (unless an incident was filed) is not an outage.

## Regression

A defect was introduced by a recent change, or reached customers briefly with no incident filed. Signals (any one):
- A merged PR was reverted within 7 days, with no associated customer-facing incident.
- An issue created with priority P1/P2 + label `regression` linked to a recent merge.
- A deploy rollback that completed before a release went customer-wide.

## Partial recovery

The outage was mitigated but the underlying defect remains latent (rollback used as fix, no RCA completed, or linked follow-up open ≥ 14 days later). Signals (any one):
- An incident is closed but the linked follow-up issue is still open ≥ 14 days later.
- The incident's "permanent fix" PR is still open or hasn't been filed.
- The post-incident review explicitly notes "we mitigated by X but haven't fixed Y."

## Near miss

An incident *was avoided* by a control catching the problem (failed canary deploy, pre-deploy check/review, revert filed before deploy, or `regression` issue filed before customer exposure with no incident).

## Discrimination guide

Walk this in order and stop at the first match:

1. Was an outage mitigated while its root cause is still open 14+ days later (follow-up issue open, permanent fix not merged)? → **Partial recovery**. (Overrides Outage and Regression.)
2. Was there customer-visible impact with an incident filed (incident issue, status-page entry, or named incident tool)? → **Outage**.
3. Was there customer-visible impact, however brief, with no incident filed? → **Regression**.
4. Was a defect reverted, rolled back, or fixed before customer impact? → **Regression**.
5. Did a control (canary, check, review) catch the problem before any defect shipped? → **Near miss**.
6. None of the above? → drop the entry; it is not retro material.

## Don't do

- **Don't downgrade based on team morale.** Categorization is descriptive, not evaluative.
- **Don't merge two outages just because they share a root cause.** Two customer-impacting events = two timeline entries; Patterns handles the shared-root observation.
- **Don't create entries for normal bug fixes** not tied to a deploy / revert / incident.

## Example assignments

| Event | Category |
|-------|----------|
| Sev 2 — payment service down 12 min, fixed by rollback, follow-up issue still open | Partial recovery |
| Sev 3 — internal search reindex failed, rolled forward with patch, customers unaffected | Regression |
| Sev 1 — auth service down 35 min, full RCA published, all follow-ups closed | Outage |
| Canary failed on the job scheduler, change reverted, no further attempt | Near miss |
| PR #1234 reverted within 6 hours, no incident filed, change was internal-only | Regression |
| Deploy rollback rolled production back to prior version after metrics dropped | Outage if an incident was filed for it, else Regression |
