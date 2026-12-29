# PR Brief (one-screen walkthrough)

One PR per message. The reviewer should know what the PR does, how big it is, and where it lands in ten seconds, before reading any detail.

## Gather

Suggested reruns are not proof the tests passed. Inspect the PR or branch directly without guessing:

```bash
# Detect the base branch (PR base wins over repo default; never hard-code main)
BASE=$(gh pr view [N] --json baseRefName -q .baseRefName 2>/dev/null \
  || gh repo view --json defaultBranchRef -q .defaultBranchRef.name 2>/dev/null \
  || echo main)
TIP=$(git rev-parse HEAD)
# A PR given by number or URL is usually not the checked-out branch: read its own head instead
#   git fetch -q origin "pull/<N>/head" && TIP=$(git rev-parse FETCH_HEAD)
B=$(git merge-base "origin/$BASE" "$TIP")
git log --oneline "$B..$TIP" | head -50
git diff --numstat "$B" "$TIP" | head -200   # bucket by top folder under src/, plus tests, docs/scripts, config
```

If a PR number or URL was passed, also fetch its metadata (`gh pr view <N> --json number,url,title,headRefName,baseRefName,state,isDraft`) so the clickable link and status are exact.

Before writing the brief, check that the commit list holds only this PR's work. Stray commits — such as unreviewed visible work riding along or already-shipped commits from an old base — are a blocker: say so on the first line and stop.

## Format

Use bold labels instead of `###` headings so the layout renders cleanly on mobile:

```
**<PR title in plain words> · <branch> · <status: ready / in review / needs you>**

**PR:** [#12345](https://<host>/<owner>/<repo>/pull/12345) · preview link if there is one

**What changes for people:** one sentence.
**Ask:** ship / review the video / pick an option. -> My pick: ...

**Size:** app +58 -35 · tests +316 -95 · docs +27 · 24 files
`app ██░░░░░░░░ tests ████████░░`        (ten blocks split by share of lines)

| Area | Files | Lines | What |
| --- | --- | --- | --- |
| Voice | 3 | +46 -24 | ... |

<mermaid: one `flowchart LR` map, areas as subgraphs, changed files as nodes, arrows for the call path the change adds or fixes. Mark new files ★ and fixed spots in red. 12 nodes max.>

<mermaid: a sequence diagram of before -> after only when behaviour changes over time (sync, gestures, animation). Before and after as two short diagrams, or one diagram with the broken step marked ✗.>

**Confidence:** high / medium / low — one line on why (review depth, live check, or what gives confidence; skip generic "tests pass" boilerplate).

**Risk:** blast radius in one line, plus what is not verified.
```

## Rules

- Always link the PR as a full clickable URL on the line under the heading, plus a preview link if one exists. Never write just `#12345`.
- Plain words first. Use file names only in the table and the diagram.
- The size bar compares real code vs tests vs docs. Focus on how much of the diff is app code.
- Put **Confidence** and **Risk** on their own separate lines so both stand out immediately.
- Drop generic `**Proof:** ran tests` filler. Include a video, preview link, or measured benchmark only when one actually exists.
- Keep the Mermaid small enough to read on a phone: 12 nodes max, short labels.
- Leave out anything that does not help the reviewer decide.
