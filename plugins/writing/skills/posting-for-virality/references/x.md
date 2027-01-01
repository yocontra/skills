# X (Twitter)

X ranks posts by predicted behavior. Followers see a post first; strangers decide whether it spreads. Verified facts below come from the open-sourced ranking code (`xai-org/x-algorithm`) and large studies. Treat any "exact weight" as a snapshot: weights move between releases, so design for the ordering, not the decimals.

## How ranking works (2026 code)

- **Candidates:** in-network posts from people you follow, plus out-of-network posts found by a neural two-tower retrieval model. `SimClusters` remains only an auxiliary source.
- **Ranker:** a Grok-derived transformer scores each post on the viewer's recent history and predicts the probability of about 20 actions. Score is the weighted sum of those probabilities.
- **Weights multiply probabilities, not counts.** Negative weights are large because reports and mutes are rare. A high rate of mutes tanks distribution; one mute does not erase a fixed number of likes.
- **Rough ordering of positive actions:** copy-link shares and replies from mutuals rank highest, then quotes, then replies and DM shares, then follows, then reposts, then likes, then dwell and photo expansion. Treat dwell as a steady small signal.
- **Bookmarks have no direct weight** in the scorer. Save-worthy posts still win because they also earn dwell, link copies, and follows. Use bookmark rate as a diagnostic, not a target.
- **Negative actions** (report, mute, "not interested", block) carry the largest penalties.
- **Freshness:** stale posts drop out of For You after roughly 48 hours unless fresh replies or quotes revive them.
- **Author diversity:** several posts close together decay against each other, so space posts out.
- **Quality classifier:** a publish-time model flags spam, AI slop, and explicit engagement bait ("like if", "repost if", "reply with your link").

## Archetypes that repeat

| Archetype | Format | Main signal | Shelf life |
|---|---|---|---|
| **Visual field guide** | Short title caption plus dense pages | Dwell, link copies, follows | 2–3 days |
| **Sharp take in a live storm** | Clear stance within hours of a launch, price change, or policy move | Replies and quotes | 6–18 h |
| **First-hand proof** | Real screenshot, benchmark, or experiment nobody could fake | DM shares and follows | 1–2 days |

Weekly mix: 1 reference piece, 2–3 live stances, 1 first-hand receipt. Drop generic tips and recycled quotes.

**Media limit:** an organic post holds at most 4 images in a grid. It is not a swipeable carousel. For 6–8 pages, chain posts in a thread or use an X Article (native long-form, up to 100K characters).

## Drafting rules

1. **First hour matters most.** Early velocity clears the test batch. Put the sharpest tension or payoff in line 1 or frame 1, readable in 2 seconds.
2. **Reply to real comments early.** Author replies lift engagement by about 8% in Buffer's fixed-effects study, and mutual replies carry extra weight. Skip low-context "reply guy" comments under big accounts; they are filtered.
3. **Stay in 1–2 lanes.** Mixed topics blur how the model places your posts.
4. **Bridge clusters.** Write from deep expertise and frame the lesson so an outsider gets it in one glance. Insider jargon caps reach near `5K–20K`; clear craft breakdowns reach `50K–250K`; universal lessons travel further.
5. **Attack assumptions, never people.** A broken industry assumption invites thoughtful quotes, and every quote puts the post in a new graph. Personal attacks draw mutes and reports.
6. **Pass the group-chat test.** People DM utility, identity ("this is what I think"), or early information. Write the 2-word caption a smart friend would put above your link.
7. **Copy the mechanic, not the skin.** Formats go Origin → Breakout → Saturation → Fatigue. Track small accounts by outlier multiple (`views / followers`), not celebrity totals.
8. **Hashtags:** use none. Use at most one for a live event. Three or more risk spam suppression.

## Links, Premium, and cadence

- **No hard-coded link penalty exists in the open code.** Links still lag because readers leave, which cuts dwell and early velocity.
- **Buffer study of 18.8M posts:** free accounts had a median under 100 impressions and 0% engagement on link posts; Premium accounts had about 600 impressions and roughly `0.28%` engagement on link posts (text `0.90%`). Small Premium accounts often out-reach larger free ones.
- **Link routing:** use an X Article or a native thread for long content. Use a direct link when you have Premium and a strong hook. Use link-in-reply to protect root-post impressions at the cost of click-through.
- **Cadence:** about 3–4 posts a day is the growth ceiling in Buffer's timing data. Tuesday to Thursday mornings test best; Saturdays and late evenings test worst.
- **Editing a post carries no code penalty.** Reach drops when an edit lands after the early window.

## Reach diagnostics

| Symptom | Likely cause | Fix |
|---|---|---|
| High replies, views stall under `10K` | Tone drove mutes and hides | Target an assumption, state a testable claim |
| Likes, little out-of-network spread | Low dwell and little worth sharing | Add numbers, a checklist, or a diagram worth 2 minutes |
| Flat first 90 minutes | Weak line 1 or muddy lane | Lead with tension, cut tangents |
| Niche peers love it, stops near `15K` | Jargon blocked bridging | Keep the depth, translate the takeaway |
| Views spike, few follows | Entertainment with no proof | Anchor in a real screenshot, benchmark, or shipped artifact |
| Outsiders misread it | Missing constraint | Say who the rule applies to in line 2 |
| Free account, link post, near-zero reach | Structural free-tier floor plus link drop-off | Move the link to a reply or use Premium and a native format |

## Swipe-file template

Track `post link`, `follower count`, `views`, `outlier multiple` (`views / followers`), `archetype`, `mechanic that triggered the share`, and `half-life`.
