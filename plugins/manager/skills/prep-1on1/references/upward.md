# Upward 1:1 prep — structure, style, and closing questions

Draft each section from the user's own gathered activity (`xfunc-meetings`, `my-docs`, `big-shipping`, `cross-team-blocks`, `escalations`) and carry-over notes, marking what only the user can supply with `TODO:`. Never ask what a source answers. Empty sections stay empty — do not pad or backfill.

The user may keep one **rolling** doc titled `Upward 1:1 prep — <Your Name>` (em-dash anchor). Step 4 reads it for carry-over; Step 6 delivers the section below for chat + clipboard so the user can paste it.

## Section template and altitude trimming

| Direction | Sections included |
|-----------|-------------------|
| `upward:1` (manager) | All six: Wins, Decisions Needed, Asks, Team, Personal / Growth, FYI |
| `upward:2` (skip-level) | Drop Personal / Growth unless the user raises it |
| `upward:3+` (exec) | Decisions Needed, Asks, FYI only; ≤ 5 bullets total |

```markdown
## YYYY-MM-DD — meeting with <Interlocutor Full Name>
*Direction: upward:N (manager / skip-level / exec)*

### Wins (1-3 headline bullets — they already saw the weekly)
- <headline outcome>

### Decisions Needed (0-3 entries)
- <concrete decision>: <preferred direction, or TODO: your call if it were yours alone?>. Need: <input | air cover | sign-off>.

### Asks (0-4 entries)
- <concrete ask>: of <manager / manager's boss / cross-team>. Why now: <forcing function>.

### Team (0-3 entries)
- <Full Name or First+Last initial>: <factual signal>. <Asking your read | flagging awareness | letting them know>.

### Personal / Growth (0-2 entries)
- <topic, or TODO: anything you want feedback on, or feedback to give?>

### FYI (0-3 entries — things they should hear from you first)
- <source + urgency (now | by next week | on record)>
```

## Decision vs Ask vs FYI & action test

Every bullet implies what the meeting should *change* ("by the end of this 1:1, X is different"):

- **Decision Needed ("Help me decide"):** genuine choice with a deadline/forcing function and your preferred direction (`input`, `air cover`, or `sign-off`). Loose ends from prior 1:1s fold in as `Resolved`, `Punted`, or `Got harder` (punted twice → "Is the punt the decision? Say it out loud.").
- **Ask ("Do / authorize / push on this"):** names *who* acts and *why now*. An ask with no visible "why now" flags that gap.
- **FYI ("Just know"):** incoming criticism, external pressure, or managed risk they should hear from you first — not weekly ship news.

## House style & things to refuse

- **Concrete:** name the thing, the people, and what changes. One idea per bullet, short enough to read aloud in ~1 minute.
- **"Would you say this out loud?" test (Team):** reframe judgments into questions (`"<person>: missed two ship dates, less in 1:1s — asking your read"` rather than `"<person> seems checked out"`). No nicknames, no private-life speculation, and no verbatim team quotes unless requested.
- **Refuse anti-patterns:** performative wins, vague people concerns, unowned asks (`"need air cover"` without who/for what), aspirational decisions with no deadline, and closed-bug counts that belong in `/status:weekly`. This doc does not pre-write feedback or predict the manager's reply.

## Closing batch of open questions

After the packet, print one numbered list of at most **five** open questions (most meeting-changing first; no catch-all "anything else?"). Drop any question the data already answered. Typical slots:

1. Open commitment from last time missing from notes.
2. Decision needed not visible in PRs/docs/issues (or `TODO:` preference on a listed decision).
3. Missing asks (headcount, budget, air cover).
4. Personal / Growth feedback to ask for or give (for `upward:1`).

When the user answers, update only the affected sections and reprint them.
