# Hacker News

Hacker News rewards primary technical work, calm discussion, and organic discovery. Tactics that lift reach on X (spicy takes, external vote blasts, reply bait) cause demotions here. Moderators (`dang` and others) add manual action on top of the software.

## Ranking

The published `news.arc` baseline:

`Score = (P - 1)^0.8 / (T + 2)^1.8`

- `P` is points minus the submitter's own vote, with detected manipulation removed. The `0.8` exponent flattens runaway winners.
- `T` is age in hours plus a 2-hour base. Gravity `1.8` means every story sinks unless new votes keep pace.
- Multipliers in the code: `nourl-factor` `0.4` for text-only posts; `lightweight-factor` (`0.3` in the public code, tighter in production) for image links, rallying-cry titles, and weak domains; `gag-factor` `0.1` for jokes; a burial factor that removes a story from the front page.
- **Controversy factor (`contro-factor`):** past roughly 20 visible comments, the score is cut when comments outrun points. In production this grew into a flamewar detector that moderators can override.
- The official FAQ adds user flags, anti-abuse software, overheated-discussion demotion, site weighting, and moderator action. Karma does not raise a story's rank.

Studies of the live site found about 20% of front-page stories carry an active penalty, and more than half of all submissions stall at 2 points or fewer. First-hour velocity beats timing tricks.

## Penalties that sink reach

- **Vote solicitation and voting rings.** The detector looks at bursts, account clusters, and metadata, not just the referrer. Asking friends, coworkers, or a newsletter to upvote or comment penalizes the story and the accounts involved. Never share the `item?id=` discussion URL for votes; share the article URL.
- **Flamewars.** Defensive founder replies and polarizing framing raise the comment-to-point ratio and trigger demotion.
- **Format penalties.** Text-only posts and lightweight links lose. Link the primary source: the write-up, paper, or repository.
- **Weak domains.** Sites that mostly carry generic or mixed-quality content, including `medium.com` and most large media outlets, start with a penalty. A personal blog or a GitHub repo does not. Never submit shorteners or archive wrappers as the main URL.
- **Duplicate and overheated topics.** Once a major thread covers an event, other links on it get buried as dupes.
- **Generated text.** HN forbids AI-generated or AI-edited text in submissions, `Show HN` introductions, and comments. Even light LLM polishing changes statistical imprints enough to trip automated classifiers, which kill (`[dead]`) flagged posts, and readers flag articles that read as machine prose. Write HN comments and `Show HN` intros by hand from a plain fact checklist.

## Titles

- 80-character hard cap. Use the article's own title unless it is misleading or bait.
- Strip the site name, cut gratuitous listicle numbers ("10 Ways to X" becomes "Ways to X"), drop superlatives and exclamation marks. Moderators rewrite hype back to plain facts.
- Add `[pdf]` or `[video]` where it applies, and `(YYYY)` for pieces more than a year old.
- First-person maker framing ("I built", "I measured") does better than "We built". A short technical parenthetical such as `(Rust)` or `(SQLite)` helps `Show HN`.

## `Show HN` and `Launch HN`

- `Show HN:` is for something you made that people can try now, with no sign-up wall, waitlist, or login. Raw demos and open-source repos with real code beat landing pages. Reaction to a quickly generated one-off is poor.
- `Show HN` is the one post type that accepts both a URL and starter text. If the text does not render, post it as your first comment.
- Write a plain, technical first comment: what it does, why you built it, key design choices or benchmarks, known limits, and what feedback helps.
- Use a personal username, not the product or company name. Use an established account: a brand-new account that replies fast in its own thread can hit rate limits. Do not ask friends to post booster comments.
- Stay in the thread and answer skeptics with specifics; concede real tradeoffs.
- Reposts: only for major overhauls, at most once or twice a year, linking the earlier thread.
- `Launch HN` is reserved for Y Combinator companies.

## Second chance and reposting

- Moderators and reviewers place overlooked stories in a public pool. The software drops pooled items onto the lower front page with a rolled-back timestamp.
- You may nominate a story, ideally someone else's, by emailing `hn@ycombinator.com`. Add an email address to your HN profile so moderators can send a repost invite.
- Never delete and repost. After a flop with almost no attention, wait two to three months for one clean repost. After real attention, wait about a year.

## Timing and content that works

- Peak traffic is Tuesday to Thursday, about 13:00–16:00 UTC. Competition is lighter on Sundays and around 00:00–01:00 UTC, so breakout odds per post can be higher. Do not over-tune this.
- Formats that hit: engineering postmortems and migrations with raw numbers; reverse engineering and teardowns; reproducible benchmarks; zero-signup interactive demos; open-source tools with real code on the landing page.

## Launch-day hygiene

- Serve the page statically or behind a CDN. A front-page spike crashes uncached dynamic pages.
- Put code, screenshots, and the answer above the fold. Skip email gates and pop-ups.

## Pre-flight check

Run the checker on human-written drafts and metadata before posting:

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/check_post.py" --platform hn --title "..." --url "..." --file draft.md
```

It validates title and URL rules (80-character cap, hype phrasing, direct `item?id=` links, shorteners, tracking parameters, `medium.com`) and runs a real neural AI text detector over the prose (code blocks stripped):

1. **`Pangram` v3** (used automatically when `PANGRAM_API_KEY` is set): lowest reported false-positive rate (`< 1%`) on structured technical prose, with per-window `Human` / `AI-assisted` / `AI` scores.
2. **`GPTZero` v2** (used automatically when `GPTZERO_API_KEY` is set): good secondary commercial check.
3. **Local `desklib/ai-text-detector-v1.01`** (MIT-licensed `DeBERTa-v3-large` model leading the `RAID` leaderboard; zero-key default run via `uv run` on Apple Silicon `MPS`, CUDA, or CPU through `detect_ai.py`).

Pass `--detector none` to run only title and URL checks, or `--detector pangram|gptzero|desklib` to pick a backend. Use detection to catch false-positive risk on human-written articles, never in a rewrite loop to push AI-generated text onto HN.

## Reach diagnostics

| Symptom | Likely cause | Fix |
|---|---|---|
| Vote burst from an outside share, then gone | Discussion link shared or votes solicited | Share only the article URL; never ask for votes |
| `50+` comments, under `25` points | Controversy demotion | Frame around data and tradeoffs, not culture war |
| Title changed | Moderator removed hype | Submit a plain factual title |
| `2–4` points after a quiet-hour post | Timing and thin substance | Strengthen proof; email for the pool |
| `Show HN` flagged or dead | Sign-up wall, landing page, or generated text | Ship a live demo or repo; write by hand |
| Comments silently `[dead]` | Classifier or user flags | Rewrite by hand; check with `showdead` |
| Stuck on `/newest` with good traffic elsewhere | Weak-domain or duplicate penalty | Publish on your own domain or link the repo |
