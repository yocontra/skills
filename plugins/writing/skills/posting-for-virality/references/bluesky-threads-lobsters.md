# Bluesky, Threads, and Lobsters

Smaller platforms reward native behavior. Do not paste a recycled X thread.

## Bluesky

- **No outbound-link penalty**, and strong click intent: publishers report about `2–3x` the referral traffic and `4.5x` the paid conversions of Threads, though total volume stays far below X. Bare link dumps still lose to a link card with context or media. Tag links with UTMs, because decentralized clients can drop referrers.
- **Discovery:** the Following feed is chronological. Discover blends your extended graph and trends. Custom feeds and **Starter Packs** (up to `150` accounts plus `3` feeds behind one Follow All link) do the real distribution; being added to a pack causes a short-term jump in reposts.
- **Alt text is a search and feed-matching signal**, not just politeness. Write descriptive alt text on every image and video.
- **Specs:** `300` graphemes per post, up to `4` images (`1 MB` each), or one video. You cannot mix images and video.
- **Data:** native video leads median interactions by about `25%` over images. Replying to comments adds a small lift (about `5%`).
- **Quote control:** authors can detach quotes or disable them, which blunts dunk-style spread.
- **Voice:** direct and human. One screenshot or short demo, a direct link, and one honest observation.

## Threads

- **Ranking** (Meta's published system card): an inventory of followed and public posts, signals (your history, author affinity, topic tags, and rolling `1`- and `6`-hour engagement velocity, especially replies and replies to replies), and predictions of like, reply, repost, click into replies, profile visit, and dwell against fast scroll-past, hide, mute, and report. The Following feed is chronological.
- **Replies are the top signal.** Replying to comments lifts engagement about `42%` in Buffer's data, the largest of any platform. About `1` in `12` interactions on Threads is a comment.
- **Ineligible for recommendation:** engagement bait ("comment X if you agree"), watermarked third-party video, unoriginal screenshots, and political or civic content by default. Check Account Status.
- **Instagram crossover:** shares and deep reply chains are what push a public Threads post into Instagram and Facebook feeds.
- **Format:** `500` characters (longer posts become a thread), up to `20` images or videos, one clickable topic tag per post (not a hashtag block), and `10,000`-character text attachments for long-form. Video and images out-engage plain text. Small accounts get strong non-follower reach because distribution follows interests.
- **Links:** there is no secret link penalty, but bare links get few replies and starve. Pair a link with a conversational hook, or put it in a reply.

## Lobsters (`lobste.rs`)

Lobsters is stricter than Hacker News. Rules below come from the public about page, tag list, moderation log, and open-source code.

- **Never submit a repository URL.** GitHub, GitLab, Codeberg, Bitbucket, and similar links are blocked, as are issue and pull-request links. Submit a blog post that explains the design and tradeoffs.
- **Scope:** computing topics that help a reader's next program. Startups, funding, management, careers, productivity, company news, and world events are off topic.
- **Ranking:** the score is on a base-10 log with a `22`-hour time window and equal vote weight. A story marked "I am the author" gets a `+0.25` boost, so ticking it is both honest and helpful. The tags `culture`, `rant`, `satire`, and `meta` carry a `-0.25` penalty and lose comment-based lift. Comment points help a normal story but are capped at its vote score, so controversy alone cannot climb.
- **Tags:** at least one non-media tag (not only `video`, `pdf`, `audio`, `slides`, `transcript`, `show`, or `ask`); up to `10`. Two users suggesting the same title or tag edit applies it. Use `ai` for developing AI, `building-ai-tooling` for building AI tools, and `vibecoding` for using AI coding tools, without combining `vibecoding` and `ai`.
- **Self-promotion:** keep it under `25%` of your stories and comments over the past year. New accounts wait about `70` days before submitting self-promotion or unseen domains, and a violation opens a moderator thread that copies your inviter on the public invite tree. Use a verified hat for official affiliation.
- **Anti-marketing traps:** tracking parameters are stripped, and any `lobsters` attribution parameter is reported to moderators. The referrer header is dropped after an hour. Titles with emoji, all capitals, or an "Ask Lobsters" prefix are rejected.
- **AI slop:** the moderation log shows deletions and domain bans for LLM-written posts and "slop rewrites" of primary sources. Submit the primary source, written by a person.
- **Moderation is public:** a public log, no shadowbans, flags that need a reason, and a flag that is ignored if the flagger also commented. Related stories in a week can be merged.
- **Volume is low** (about `20–30` stories a day), so one good post gets more attention than on Hacker News.
- **Pre-flight check:** run `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/check_post.py" --platform lobsters --title "..." --url "..." --file post.md` to catch blocked forge URLs, `lobsters` tracking parameters, title violations, and run neural AI detection (`Pangram` v3, `GPTZero`, or local `desklib/ai-text-detector-v1.01`).
