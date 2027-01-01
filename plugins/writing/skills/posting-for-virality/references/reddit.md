# Reddit

Reddit pairs a steep early-vote clock with subreddit-level human moderators and hidden account-quality filters. Posts that read like ads die fast, even for good products.

## Ranking

- **Classic `Hot`:** `log10(net votes) + submission time / 45000 seconds`. The first `10` net votes are worth as much as the next `90`, which are worth as much as the next `900`. Every `12.5` hours of age costs one decade of votes. The clock uses the time of submission, not the time of each vote, and comment count is not a term.
- **Why the first 30–60 minutes still matter:** a post needs roughly `10–30` net upvotes in that window to leave `New`, reach `Rising`, and get shown to more people. An early upvote also raises the odds of later upvotes (about `+32%` in an academic study of social herding). A post at `50%` upvoted or lower cannot lift.
- **Home feed (`Best`):** a machine-learned recommender predicts upvote, comment, click, and dwell, surfaces posts from small subreddits to non-members, and hides posts you have seen. Comment depth and dwell therefore help reach there, even though classic `Hot` ignores them.
- **Comments (`Best`):** ranked by the lower bound of a confidence interval on upvote ratio, so a calm, well-rated late reply can pass noisy early comments.
- **Quiet flops are common.** A large study found about half of the links that later went viral were ignored the first time they were posted. A weak first day does not always mean weak content.

## Timing and crossposting

- Large general subreddits peak around 7–9 AM US Eastern (12:00–14:00 UTC), with weekends and Mondays strong. Niche and non-US subreddits follow their own audience: check top-post timestamps before assuming Eastern time.
- A native crosspost has its own votes and comments, and gets no spam-filter exemption. Many technical subreddits block crossposts.
- Post in a small, fitting subreddit first, then a larger one. Large-to-small order hits audience fatigue. Stagger by `4–24` hours and rewrite the title for each community.

## Account readiness and filters

- **Contributor Quality Score:** every account has a hidden tier from lowest to highest. Email and phone verification, two-factor authentication, clean history, and stable network and device help. Rotating VPNs hurt. Moderators can hold low-tier posts in the queue with an automatic rule or the Reputation Filter.
- **Crowd Control** judges standing inside one community, so a high-karma account that is new to the subreddit can still be held.
- **Automatic rules** often require 30–60 days of account age and `50–500+` comment karma. Build standing by helping in the community first.
- **Hard traps:** link shorteners (`bit.ly`, `t.co`, and similar) are removed site-wide and moderators often cannot approve them. Heavy tracking parameters raise spam risk. Use a clean canonical URL.
- **Editing in a link** after posting can send the post back to the queue in subreddits that watch edits. Finalize copy and links before you submit.
- **Blasting** the same link across many subreddits in a short window triggers filters and can burn the domain.

## Promotion rules

- **Vote manipulation** (asking outside groups to upvote, alternate accounts) leads to suspension. Never send a vote link to a chat or newsletter.
- Reddit retired its single site-wide "10%" page. Many subreddits still enforce a `90/10` ratio or stricter rules, so read the sidebar, flair requirements, and showcase-thread rules before posting.

## Copy craft by subreddit type

- **Project showcase:** text post with a short looping clip or GIF near the top, plus builder context.
- **Programming, web, self-hosted:** a deep technical write-up (architecture, benchmark, failure mode) with the repo or demo link at the end. Glossy promo video gets removed or downvoted.
- **Startup and business:** a specific metric, a real setback, and an open question. Generic listicle hooks ("5 lessons from launching") read as slop.
- **Interactive and utility:** a working sandbox with no sign-up wall.
- Disclose ownership in the first two lines. Use a concrete, peer-level title. End with a real technical or design question to start a comment tree.
- Stay in the comments, answer skeptics fully, and admit limits.

## Reach diagnostics

| Symptom | Likely cause | Fix |
|---|---|---|
| Removed within minutes | Broke a self-promotion, flair, or showcase rule | Read the sidebar; lead with a standalone write-up |
| You see it, nobody else does | Reputation Filter, low quality tier, Crowd Control, shortener, or shadowban | Check your profile logged out; verify email and 2FA; use a clean URL; appeal at `reddit.com/appeals` |
| Post vanished after an edit | Rule that watches edited posts | Finalize links before posting |
| Stuck at `0` points | Ad tone, hidden affiliation, bare link | Disclose ownership; put the takeaway in the body |
| `1–3` upvotes, `100%` upvoted | Quiet `New` queue or off-peak timing | Retest the title at the subreddit's peak hour or try a better-fit community |
| Drop after an outside share | Looked like vote brigading | Never send outside groups to vote |
