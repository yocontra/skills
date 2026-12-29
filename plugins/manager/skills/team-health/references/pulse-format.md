# Digest format

The output is chat-friendly Markdown (Slack, Teams, or similar). Concise enough to skim in 30 seconds before a team meeting or 1:1s. Sections only appear if they have content (except Project pulse, which always shows when projects are configured — that's the lead).

## Contents

- Section order (top to bottom)
- Header
- Project pulse
- Active incidents
- Stuck PRs
- Overdue issues
- Service health
- On-call right now
- Footer
- Tone and style

## Section order (top to bottom)

1. Header
2. **Project pulse** (lead — one block per active project)
3. Active incidents (most urgent cross-cutting signal)
4. Stuck PRs (project blockers)
5. Overdue issues (project blockers)
6. Service health (failing CI, etc.)
7. On-call right now
8. Footer (green-vibe / nothing-flagged)

## Header

```
*Team pulse — <YYYY-MM-DD>*
<small one-liner: how many people, mode, project count>
```

## Project pulse

The lead section. One block per active project doc or GitHub milestone, in the order they're listed (manager's priority order). Skip the section entirely when there are no projects.

```
📋 *Project pulse*

*<project title>* — <doc link>
- ✅ <milestone> — shipped <date> (<PR link>)
- 🟢 <milestone> — moving (<N PRs in window>, latest: <link>)
- 🟡 <milestone> — quiet (<N> days, target <date>)
- 🔴 <milestone> — blocked: <reason from project doc>
- ⏳ <milestone> — uncertain linkage; ask the team
```

Per-project rules:

- **At most 5 milestones per project** in the digest. Prefer moving / quiet / blocked over already-done; drop done milestones older than 14 days.
- If a project doc has no parseable milestones, render: `*<title>* — no milestones detected; <doc link>`. Don't fabricate.
- If every milestone is done or moving, render the title line plus: `🟢 on track — N moving, M done`.

## Active incidents

Most urgent first. Omit the whole section if empty.

```
🚨 *Active incidents*
- <severity> <service>: <title> (<owner>) — <link>
```

## Stuck PRs

```
🟡 *Stuck PRs* (<active count>, plus <ancient count> ancient)

_Up to 90 days, oldest-first:_
- @<login>: <title> — open <N>d, <state> (<link>)

_>90 days (likely abandoned — close or revive):_
- @<login>: <short title> — <N>d (<link>)
```

`<state>` indicates *why* it's stuck: `awaiting review`, `awaiting author`, `merge conflict`, `failing CI`, `inactive`. Cap active stuck at 10 (oldest-first) and ancient at 5 examples (plus count). If active count is zero but ancient count is non-zero, still print the section. Stuck PRs are project blockers, not an IC scoreboard; `@<login>` is for ping convenience only.

## Overdue issues

```
🔴 *Overdue issues* (<count>)
- @<login>: <title> <issue link> — <reason> (P<priority>, <state>)
```

`<reason>` is `past target date`, `open <N>d at P1/P2`, or `no activity in <N>d` (priority order in [pulse-risk-rules.md](pulse-risk-rules.md)). Cap at 10.

## Service health

```
🛠 *Service health*
- <service>: <count> failing CI runs in 24h (most recent: <link>)
- <service>: <count> active alerts
```

Omit if everything is green.

## On-call right now

```
📟 *On-call*
- <service>: @<login> (until <date>)
- <service>: ⚠️ NO COVERAGE for <time window>
- <service>: @<login> (back-to-back — finished <prior service> <date>)
```

Always shown if an on-call schedule is configured.

## Footer

- With projects and nothing flagged: `✅ Projects moving, nothing else flagged.`
- Without projects and nothing flagged: `✅ Nothing flagged.`

## Tone and style

- **No editorializing or lecturing.** State the facts; the manager grades.
- **No per-person activity / commit-cadence section.**
- **Bare URLs**, `@<login>` identifiers, severity emojis on section headers only (except Project pulse milestone emojis).
- **No filler prose between sections.**
