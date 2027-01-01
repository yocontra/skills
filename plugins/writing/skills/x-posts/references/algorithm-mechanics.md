# Interest-graph algorithm mechanics

Reference guide for auditing reach, planning a weekly posting mix, and tracking outlier formats on X and similar interest-graph feeds (TikTok, Reels, Shorts).

## Ten structural mechanics

1. **First-hour gate (30–90 min velocity).** New posts enter a small seed batch before freshness decay drops them. Strong early interaction clears the seed gate and unlocks 24–72 hour out-of-network waves. Put the sharpest tension or visual payoff in line 1 or frame 1.
2. **Signal hierarchy.** Ranking models weight actions by conviction: `Reply + author thread` > `Bookmark` > `DM / off-platform share` > `Repost / Quote` > `Dwell + swipe` > `Like`. Treat author replies inside hour 1 as part of publishing, not an afterthought.
3. **Asymmetric negative-signal penalty.** A single mute, hide, block, "not interested" click, or quick app exit cancels dozens of likes. Anger sparks fast clicks and rapid death once negative feedback builds.
4. **Interest-graph clustering.** Recommendation models route posts using vector embeddings and `SimClusters`. Mixing unrelated topics widens the embedding and sends posts to the wrong test audience. Keep most output in 1–2 core lanes.
5. **Cross-cluster bridging.** Reach scales with how many interest clusters understand the post:
   - Hyper-internal jargon: `5K–20K` ceiling.
   - Clear craft breakdown: `50K–250K` across 2–3 adjacent clusters.
   - Universal human or tech law: `500K–5M+` across 5+ clusters.
6. **Dwell-time physics.** Pre-tap behaviors register before any button click. A simplified ranking model looks like:
   `Score = w1*P(dwell) + w2*P(save) + w3*P(reply) + w4*P(share) - w5*P(mute/hide)`
   Design for a 2-second visual stop and a 2-minute read. Multi-image portrait sets earn a fresh interaction event per swipe.
7. **Bookmark-to-like ratio (utility over applause).** Reference posts earn `> 1%` bookmark rate (`bookmarks / impressions`; `1.5–3%+` sits in the outlier quadrant) and `>= 1:1` bookmark-to-like ratio. High likes with flat bookmarks usually signal light entertainment that plateaus early.
8. **Productive friction and the quote-post loop.** Every quote-post republishes the original inside another author's graph. Challenge a weak assumption or stale industry rule to invite thoughtful quotes. Never attack an individual; personal heat drives mutes and reports.
9. **Dark-social multiplier.** Links copied into Slack, WhatsApp, `iMessage`, or Discord carry strong external-click conviction. People share utility, identity ("this says what I think"), or alpha ("read this early"), never self-promotion.
10. **Format fatigue and small-account advantage.** Every format follows `Origin → Breakout → Saturation → Fatigue`. Reverse-engineer the mechanic within 48 hours and adapt it to fresh material. Small sharp accounts (`4K` followers) often hit `20x–50x` follower multiples because dormant followers drag down the seed-batch rate of huge accounts (`400K`).

## Reach diagnostics

| Symptom | Likely cause | Fix for next post |
|---|---|---|
| High replies, stalled `< 10K` views | Negative signals (mutes, hides, blocks) outweighed reply depth | Attack an assumption instead of a person; replace snark with a testable claim |
| High likes, weak out-of-network spread | Low bookmark utility and flat dwell time | Add concrete numbers, a step list, or a saveable diagram worth 2 minutes of study |
| Flat velocity in first 90 minutes | Weak frame 1 or line 1; muddy topic lane | Front-load tension in `< 2 s` and cut unrelated side tangents |
| Niche peers love it, stops near `15K` | Insider jargon blocked cross-cluster bridging | Keep expert depth, then translate the core lesson into plain language |
| Views spike, few new follows | Entertainment or rage without primary proof | Anchor the post in a real screenshot, benchmark, or shipped artifact |
| Quotes from outsiders misunderstand it | Missing constraint or ambiguous thesis | State who the rule applies to and where it breaks in line 2 |

## Outlier swipe-file template

Track posts by **outlier multiple** (`views / followers`), not raw celebrity view totals.

| Post link | Follower count | Views | Outlier multiple | Archetype | Structural mechanic | Half-life |
|---|---|---|---|---|---|---|
| `[url]` | `[N]` | `[M]` | `[M / N]` | Visual guide / Storm take / Primary proof | `[What triggered save, quote, or DM]` | `[6–18h / 24–48h / 48–72h]` |
