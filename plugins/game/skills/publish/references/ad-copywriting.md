# Paid ad and short-form post copywriting

Your video ad earns the stop; the post copy beside it removes friction and closes the
tap. Plan both together so the caption complements the first 3 seconds instead of
repeating words already burned into the frame. Platform limits and policy summaries
below are external facts (verify live ad-manager specs before launching).

For video production, safe zones, and Blind UA Critic QA, see
[mobile game UA Reels ads](reels-ads.md). For `$10/day` creative isolation and Meta
diagnostics, see [paid UA ops](paid-ua-ops.md). For store listing copy, see
[ASO copywriting](aso-copywriting.md).

## Contents

- [Platform surfaces and truncation limits](#platform-surfaces-and-truncation-limits)
- [Video-to-post complement rule](#video-to-post-complement-rule)
- [Google App Campaigns `5×5` modular matrix](#google-app-campaigns-55-modular-matrix)
- [Ad-to-store continuity](#ad-to-store-continuity)
- [Paid vs organic differences](#paid-vs-organic-differences)
- [Policy and anti-slop gate](#policy-and-anti-slop-gate)
- [Testing and Blind Scroll Critic pass](#testing-and-blind-scroll-critic-pass)

## Platform surfaces and truncation limits

Write the **entire hook inside the visible pre-truncation window**. Anything past the
cut sits behind `...more` where most viewers never tap.

| Surface | Visible hook budget | Full limit | Secondary field | Hashtags / Emoji |
|---|---|---|---|---|
| Instagram Reels (Meta paid) | `~44` chars primary | `125` chars recommended | Headline `~40` chars · Link desc `~25–30` chars | `0` hashtags · `0–1` emoji max |
| Facebook Reels (Meta paid) | `~40` chars primary | `125` chars recommended | Headline `~55` chars · Link desc `~25–30` chars | `0` hashtags · `0–1` emoji max |
| Meta Feed | `<= 125` chars primary | `2,200` chars | Headline `<= 40` chars · CTA `Play Game` / `Install Now` | `0` hashtags · light emoji |
| Meta Stories | Short overlay (`~40–60` chars) | No `...more` fold | Short card/CTA `Play Game` / `Install Now` | `0` hashtags · minimal text |
| TikTok Paid / Spark Ads | First `~50` chars clear of CTA | `100` chars recommended | Display name + pinned comment hook | `0` paid · `1–3` niche tags on organic/Spark (skip `#fyp`/`#viral`) |
| YouTube Shorts (organic / Ads) | `<= 40–50` chars title | `100` chars title | `2–3` line description with honest link | `1–2` topic tags max |
| Google App Campaigns (`UAC`) | `5` Headlines `<= 30` chars | `5` Descriptions `<= 90` chars | Combined dynamically in any pair | No emoji spam or `ALL CAPS` |

*Verify exact button labels (`Play Game`, `Install Now`, `Download`, `Learn More`) in
each ad account: action-specific game CTAs (`Play Game`) typically outperform generic
`Learn More` on mobile games.*

## Video-to-post complement rule

Never paste the video's spoken opener verbatim into the post caption. Give each element
one distinct job:

- **Video (`0–3 s`):** visual stakes, core verb, and motion hook.
- **Post primary text:** the **missing tap trigger** — a skill dare, concrete scene, or
  friction-remover proof.
- **Headline / CTA button:** clear outcome or action (`"Freeze. Shatter. Hold the gate."`
  + `Play Game`).

### Four proven post copy angles

1. **Micro-challenge / skill dare:** invites immediate competitive instinct.
   - *Example:* `"Most players miss this bend on Wave 1. Can you save the gate?"`
2. **Concrete scene / fantasy:** drops the reader into the premise in one image.
   - *Example:* `"Your street already has ghosts hiding on real corners."`
3. **Friction-remover proof:** kills the #1 silent objection before the tap.
   - *Example:* `"Offline. No sign-up. 60-second runs when you have a break."`
4. **Honest solo-dev / Spark voice (organic & UGC):** human, unpolished, zero brand-speak.
   - *Example:* `"Spent 3 weeks tuning this 4-chain shatter so it actually feels crisp."`

*On organic Reels and TikTok, pair the caption with one concrete **pinned comment**
referencing a timestamp or question (for example, `"Wait for the swap at 0:03 — would
you have shot orange or blue?"`) to lift replay views and comments.*

## Google App Campaigns `5×5` modular matrix

Google mixes and matches Headlines (`<= 30` chars) and Descriptions (`<= 90` chars)
automatically. Write every line to stand alone cleanly with zero awkward cross-pair
repetition:

- **Headlines (`5`, each `<= 30` chars):** `1` brand+genre, `2` core verb/thrill,
  `3` challenge/depth, `4` progression/boss/biome, `5` friction-remover (*"Plays offline
  in short runs"*).
- **Descriptions (`5`, each `<= 90` chars):** cover distinct value pillars (core loop,
  signature mechanic, progression/variety, tactile feel/audio, quick zero-friction start)
  without starting all five with the same verb.
- **Read-check pairs:** test at least 4 random Headline + Description combinations to
  confirm none repeats the same phrase back-to-back.

## Ad-to-store continuity

When a post copy angle wins spend, echo that exact promise on the destination page:

- **iOS:** route Meta/TikTok traffic to a matching keyword-free **Custom Product Page
  (`CPP`)** whose first screenshot and promo line mirror the ad angle (preserving
  zero-ATT attribution).
- **Android:** match `utm_content` tags to the angle and verify the hero screenshot
  reflects what the post promised.

## Paid vs organic differences

- **Paid Reels / TikTok:** optimize for **instant tap clarity** and zero friction. Cut
  hashtags, rambling dev stories, and comment bait that dilutes outbound CTR.
- **Organic Reels / Shorts / TikTok:** optimize for **replay views, comments, and saves**.
  Ask one sharp gameplay question or drop one timestamp cue; never stuff 15 hashtags.

## Policy and anti-slop gate

- **Meta Personal Attributes policy:** avoid calling out personal traits, boredom,
  mental state, or demographics directly (*"Bored at work?"*, *"Only tired moms love
  this"*, *"Feeling stressed?"*). Frame the situation around the **game**, never the
  viewer's personal condition.
- **No false claims or dark urgency:** never write `"Free"` if upfront-paid, never
  claim `"#1"` or fake player counts, never use fake *"Removed tomorrow!"* scarcity,
  and never promise mechanics missing from the first 5 minutes.
- **Anti-AI-slop ban list:** cut *"Dive into"*, *"Embark on"*, *"Are you ready to..."*,
  *"Endless fun awaits"*, *"This will blow your mind"*, em-dash stacks, and filler
  adverbs.

## Testing and Blind Scroll Critic pass

1. Draft **`3` distinct angle variants** per winning video (for example: skill dare,
   concrete scene, friction-remover). **Hold the video constant** when testing copy
   variants so total ads per `$10/day` set stay at **`2–3`** (never cross `3` videos ×
   `3` captions in one `$10/day` ad set; see [paid UA ops](paid-ua-ops.md)).
2. **Preview truncated at `45` chars and `100` chars** directly beside **frame 1** of
   the video — confirm the visible stub makes complete sense with zero awkward word cut.
3. **Blind Scroll Critic check:** show a fresh reviewer only frame 1, the `45`-char
   primary text, headline, and CTA button (no brief) and ask: *"Would you pause and tap?
   What game is this? What feels fake or generic?"* Rewrite before uploading
   `status=PAUSED` ad drafts.
