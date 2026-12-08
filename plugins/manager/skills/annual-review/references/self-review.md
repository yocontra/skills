# Personal self-review — data sources, template, and closing batch

## Data sources (Step 2)

1. **Project docs & READMEs:** search targeted terms (`grep -rli --include='*.md' '<project>' <dir> | head -20`) in `docs/`, `~/notes`, or a named doc tool (batch reads ~8 per message). Read owner fields near the top (keep docs the user owns, noting scope, dates, partner teams, change log) and project READMEs for accurate stack/purpose/benchmarks.
2. **Weekly status notes:** delegate extraction to return only `<user>`'s entries grouped by month for the cycle.
3. **GitHub PRs & issues:** crawl merged PRs per quarter (`gh search prs --author "$ME" --merged --merged-at "$Q_START..$Q_END" --json number,title,url,repository,closedAt,labels --limit 1000`; split by month if 1000). Quarter agents read substantial PR bodies only (`gh pr view <n> --repo <r> --json body --jq .body | head -60`), filter minor work (small fixes, refactors, bumps, CI, test tweaks), and return 3–6 outcome bullets per month + seen count. Pull closed/filed issues (`--limit 500`) and milestones for up to 50 major issues (`jq -r '.[].url' | head -50 | xargs -P 6 -I{} gh issue view {} --json url,milestone`). Use Jira/Linear only if named.

## Output structure

```markdown
# Self-Review — <Cycle start> → <Cycle end>

*<One line: team(s) this cycle and any role change>*

## Monthly Activity Log

**<Month YYYY> — <short project tag> (<N> PRs if heavy-code).** One declarative paragraph leading with the project, then the concrete outcome.

## <Impact / Execution / Collaboration / Growth — or user's form categories>

<Prose demonstrating the rubric criteria without reciting them.>

*As a manager (since <month>):* <short sub-paragraph, only if the user manages people; honest about early tenure.>

**<Extra form prompt, if any>.** <Omit if the user's form has none.>

## Goals & Development

**Goals for next cycle.** <Next-cycle focus tied to team/org needs.>
**Where I want to develop / how my manager can help.** <Growth edges and concrete asks.>
```

### Default rubric mapping

- **Impact:** outcomes that moved user/customer/business goals; highest-leverage choices; *(manager)* set team direction.
- **Execution:** shipped end-to-end with quality, owned trade-offs and decisions; *(manager)* kept team focused and delivery predictable.
- **Collaboration:** cross-team delivery, working in the open, mentoring/unblocking; *(manager)* clear feedback, recognizing others.
- **Growth:** new skills/domains, smart risks, tools others adopt; *(manager)* grew people on the team.

**Ratings:** never pick a rating; leave it blank for the user (note which categories the evidence supports most if asked).

## Defaults & closing questions

| Gap | Default (stated in Assumptions) |
|-----|-----------------------------------|
| Cycle window | From `$ARGUMENTS`; else last 12 months |
| Rubric | Impact / Execution / Collaboration / Growth above |
| Owned vs contributed | Owned = authored design doc or most merged PRs; else contributed |
| Role/team change | Inferred from repo/team PR history; manager sub-note only with reports on team |
| Numbers / emphasis | API-verified counts only; user numbers marked "confirm this is current"; largest scope leads |
| Manager moments | `TODO: a hire, an IC growth story, a team norm you set` (never invented) |

Closing batch (after draft, ≤ 7 numbered questions, dropping any already answered; never ask for ratings or Step 2 data):
1. Cycle window and custom form categories/prompts?
2. Owned vs contributed project split corrections?
3. Missed team, role, or scope changes?
4. Live impact numbers to stand on (users, jobs/day, adoption) and current figures?
5. Big-looking commits that were minor, or small work to highlight?
6. One or two anchor docs to match voice?
7. *(Managers)* Concrete manager moments for the sub-notes?
