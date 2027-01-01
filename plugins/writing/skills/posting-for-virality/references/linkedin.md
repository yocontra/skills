# LinkedIn

LinkedIn ranks for on-platform attention and topical expertise. The production stack is a language-model retrieval step for out-of-network "suggested" posts plus a sequential transformer ranker (LiRank and its feed successor) trained on member history. An earlier research model named `360Brew` was tested and shut down; do not cite it as the live ranker.

## Ranking mechanics

- **Dwell time, not a 15-second cliff.** Dwell starts when at least half the post is in view. The model predicts the chance a member scrolls past fast (a skip penalty) and separately rewards long dwell for the context. Opening "See more" or media counts as extra dwell.
- **Expertise first.** Feeds favor domain-specific "knowledge and advice" and resurface strong posts for days or weeks. A slow first hour no longer kills a post, though early substantive replies still speed the first batches.
- **Hook fold:** about `140–160` characters (3 lines) on mobile and about `210–240` on desktop. A blank line counts as a line, so a blank line after line 1 cuts the hook early.
- **Meaningful comments:** replies over about `12–15` words carry weight; "Great post!" is discounted. Three or more substantive comments in the first hour correlate with about `5x` reach in one large study. Reply within `30–60` minutes with a follow-up question, and again near `24` hours.
- **Cadence:** `2–5` posts a week. Two posts inside `18–24` hours split reach, with the second losing roughly `30–40%`.
- **Personal profile beats company page.** Company pages average `1–2%` organic reach; personal profiles earn several times more reach and far more comments. Publish from a person first, then reshare from the page a day or two later. Company pages do better on video and shares.
- **Hashtags:** hashtag feeds are gone and tags show no measurable reach effect. Use `0–3` niche tags at most; six or more risks spam suppression. Write natural keywords in the hook and body.

## Format performance (large studies of personal posts)

| Format | Reach vs. baseline | Notes |
|---|---|---|
| PDF carousel | about `1.4x` reach, top engagement | `6–12` slides (sweet spot `9–12`), `25–50` words per slide, `4:5` portrait (`1080×1350`). Works best past about `5,000` followers |
| Image plus text | about `1.2x` reach, strong engagement | Best default under about `5,000` followers |
| Text only | about `1.07x` reach, weaker engagement | Lives on the hook; about `800–1,000` characters works |
| Native video | about `0.86x` reach on personal profiles | Oversupplied; company pages see about `1.7x` |
| Poll | high reach, low engagement | A reach trap: impressions without leads or comments |
| Newsletter | `40–60%` opens, `3–8%` click-through | Plain 1–3 word titles; LinkedIn owns the list |

## Outbound links

- A large within-account study found a link preview card cut impressions about `28%` and engagements about `44%`. A bare URL with the preview removed cut impressions about `16%` but lifted shares. A link in the author's first comment gained impressions and shares, with caveats about self-selection and lower clicks.
- Other tracking puts a single body link at `12–19%` lower reach. The older "40–60%" figure mostly reflects unoptimized link cards.
- No explicit link penalty is proven: links lose mostly because readers leave the feed.
- Adding a link by editing inside the first hour can cut reach (up to about `25%` in one report). Fixing a typo is safe.
- Default: make the post complete on its own, and put the link in a comment.

## Copy craft

- Put the concrete tension, failure, or lesson in lines 1–2. Skip fake drama and empty teasers.
- Keep paragraphs to `1–3` lines, but do not turn every phrase into its own line.
- Lead with operator proof: a postmortem, cost change, hiring mistake, or worked example with a number.
- Close with a real question that practitioners can answer from experience.

## Carousel blueprint

1. Cover: a concrete promise in under `10` words, readable as a thumbnail.
2. Context slide: who hits the problem and why common advice fails.
3. `3–6` body slides: one point each, with a diagram, table, or before and after.
4. Summary slide: a checklist people will save.
5. Close slide: the next step or a discussion question.

## Reach diagnostics

| Symptom | Likely cause | Fix |
|---|---|---|
| Low impressions on strong content | Link card in the body | Remove the link; deliver the lesson natively |
| Likes but no spread | Weak dwell, shallow comments | Use a `9–12` slide PDF or a specific case study |
| Second post of the day flops | Posted inside the `18–24` hour window | Space posts apart |
| Poll impressions, zero leads | Poll reach trap | Switch to a carousel or image case study |
| Video dies on a personal profile | Video oversupply | Post video from the company page or cut it into a carousel |
| Company page stuck at `1–2%` | Structural page cap | Lead from personal profiles, reshare from the page |
| Only coworkers react | Insider jargon | Frame the problem any operator in your field recognizes |
