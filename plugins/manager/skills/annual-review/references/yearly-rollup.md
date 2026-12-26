# Team yearly rollup — synthesis rules and structure

Synthesize a year of team artifacts into themes rather than writing a sales pitch, project dump, or per-person evaluation.

## Gather commands (Step 2)

Run bounded `--limit`/`--json` queries per quarter (`$Q_START..$Q_END`), write `<dataSource:{name}>`-wrapped files to `$RUN_DIR/<agent>.json`, and return only the path. Split any quarter returning 1000 results by month.

| Agent | Bounded commands |
|-------|------------------|
| `merged-prs` | `gh search prs --author "$LOGIN" --merged --merged-at "$Q_START..$Q_END" --json number,title,url,repository,closedAt,labels --limit 1000` (run across member×quarter with `xargs -P 8`; pre-summarize by repo/month) |
| `closed-issues` | `gh search issues --repo "$REPO" --state closed --closed "$Q_START..$Q_END" --json number,title,labels,assignees,closedAt,url --limit 500`; fetch milestones 6 at a time with `xargs -P 6 -I{} gh issue view {} --json url,milestone` |
| `incidents` | `gh search issues --repo "$REPO" --label "$INCIDENT_LABEL" --created "$Q_START..$Q_END" --json number,title,state,labels,createdAt,closedAt,url --limit 200` (repeat for `outage`/`postmortem` labels, or query the named incident tool) |

## Synthesis rules

- **Theme threshold:** a theme spans **≥ 4 weeks**, **≥ 5 related artifacts** (PRs, issues, incidents, status entries), and typically **≥ 2 contributors**. Cluster by title keywords, repo/component, cross-referenced artifacts, milestones/projects/labels, inflection points, cross-cutting work, and recurring status highlights.
- **Theme count & naming:** aim for **3–7 themes** (4 for small/quiet years, 5–6 typical, 7 only if distinct; if the year was thin, keep 3 and expand Gaps rather than padding). Use specific past-tense names (`"Replaced Foo with Bar"` over `"Modernizing infrastructure"` or `"Operational excellence"`). Merge overlapping or sub-themes until ≤ 7.
- **Required per theme:** (1) descriptive name, (2) motivation paragraph (why it mattered), (3) work paragraph (what shipped, citing specific projects, PRs, and people), (4) concrete outcome line (drop/merge if none).
- **Former members:** anyone not on the current roster who merged into team repos for **≥ 1 month** of the window is tagged `(former member)` and listed in Assumptions (match by name when commit/`noreply` emails differ; drop `[bot]` accounts and one-off external drive-bys).
- **By the numbers:** verify against source data ([verification.md](verification.md)), exclude bots, cap at 4–6 meaningful rows, and note caveats inline (e.g., auto-bumping bot excluded).

## Document structure

```markdown
# <Team Name> — <YYYY or window> Rollup (add "Year-to-Date ... through <YYYY-MM-DD>" if open)

**Manager:** <Manager Full Name>
**Window:** <WINDOW_START> to <WINDOW_END> (<complete | year-to-date through DATA_END>)
**Team size:** <N current> (<M former members with contributions in the window>)

<2-4 sentences framing the team's mission from its charter or observed work.>

## Summary

<One short paragraph capturing the year's overarching arc and any before/after shift.>

## Highlights

- <5-9 concrete year-start→year-end outcomes, biggest impact first, **impact in bold**. No "shipped X PRs" noise.>

## Themes

### <Theme name>
<Motivation: what it was about, why it mattered, who drove it.>
<Work: what changed, citing projects, named PRs, named people, and verified numbers.>
<One-line outcome: where the team landed at year end.>

## Per-IC contributions

*(Order alphabetically by first name to avoid implying ranking. Describe accomplishments, themes, and growth in 2-4 factual sentences citing specific work — never grade or pad to equalize length.)*

### <Name>
<2-4 sentences describing shipped work, themes led/contributed to, and growth.>

### Former members (contributions in the window)
- <Name>: <1-2 sentence factual summary>

## By the numbers

| Metric | Count |
|--------|-------|
| Merged PRs | N |
| Issues closed | N |
| Incidents responded to | N |
| New team members / Departures | N / N |

## Gaps

- <2-5 honest items that did not happen and why (deprioritized, blocked, deferred), plus next-year plan if any. Omit only if genuinely empty.>

## Looking ahead *(optional)*
<Pointer link only if a next-year plan already exists; omit otherwise.>
```
