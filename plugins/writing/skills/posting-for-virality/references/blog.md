# Blog / long-form target page

A technical or product post is both a standalone piece and the destination for Hacker News, Reddit, X, and LinkedIn links. Earn attention in the first three sentences and back every claim with evidence a reader can check.

## Pick a shape first

| Shape | Spine |
|---|---|
| **Bug hunt** | Weird symptom first, optional summary, chronological trail with false leads, root cause, systemic fix |
| **Engineering deep dive** | Problem and constraints, rejected options, final design with numbers or diffs, tradeoffs and limits |
| **Migration or benchmark teardown** | Scale or cost cliff, or a common assumption; test setup; before and after data; limits and when not to switch |
| **Visual explainer** | Smallest working case, then one real-world constraint at a time, with a diagram or interactive demo, then fallbacks |
| **Product or feature launch** | What changed and why it matters in sentence 1, walkthrough or benchmark, how to try it, open limits |
| **Postmortem** | Exact event and impact, root cause, guardrail fix, lesson others can reuse |
| **Opinion or essay** | Falsifiable thesis in paragraph 1, evidence from direct experience, strongest counterargument, implication |

Formats that spread widely on technical sites: debugging mysteries, "why we left X" with real cost data, benchmark studies that fill a gap in measured facts, interactive explainers, and comprehensive "why X is harder than you think" references.

**Company-blog test:** the post should still make sense and help a reader if an unrelated company had published it after yours closed. Keep the product call to action short and skippable.

## Opening and thesis

- Cut throat-clearing ("In today's fast-paced world", "Building software is hard"). Start on the concrete problem, surprising result, or falsifiable claim in the first 2–3 sentences.
- For bug hunts and outage stories, open on the strangest symptom or the blast radius, add a one- or two-sentence summary or jump link, then keep the suspense instead of spoiling the fix.
- Make the claim as strong as it can be without becoming false. Cut timid hedging and hype.
- Write for one reader at a defined level, such as a peer or your past self. Explaining beginner and expert material together bores both.
- State who the advice applies to: scale, team size, language, workload.

## Evidence and honesty

- Ground claims in primary evidence: benchmarks with setup conditions, code or diffs, latency or cost deltas, diagrams, screenshots, and observed failures.
- Never invent metrics, quotes, or customer stories. Mark gaps with `[TODO: ...]` and list them once at the end.
- Show the messy middle: dead ends and wrong hypotheses separate earned experience from a restated manual or generated prose.
- Name tradeoffs and where the design breaks. Show rejected options in a line or two.
- Substance beats arbitrary brevity. Viral technical posts are often `1,500–2,000+` words with code or data. Cut fluff, not evidence.

## Structure and pacing

- Write claim-bearing `H2` headings so someone who reads only the headings follows the argument. Replace "Background", "Overview", and "Conclusion" with the takeaway. Readers scan headings in a layer-cake pattern.
- Use progressive disclosure: simplest case first, then real-world edge cases, with deep detail in marked sections.
- Put an example before the rule. One claim per section. Paragraphs of `2–4` lines.
- Use diagrams that pass a squint test (the flow is clear at a glance) and keep code separate from data-flow diagrams. Keep interactive widgets light and safe for mobile scrolling.

## Title, summary, and distribution

- **Title:** at most `80` characters. Name the subject, constraint, or result. Plain or first-person framing ("I measured", "How we") beats superlatives and bait.
- **Summary:** a one- or two-sentence takeaway for RSS, chat, and newsletter curators, who pick posts they can summarize in two sentences.
- **Link card:** `1200×630` image, `summary_large_image`, with the key visual in the center so platform overlays do not cover it. Use a diagram or chart, not a logo.
- **Feed:** publish a full-text RSS or Atom feed with safely escaped code blocks.
- **Hosting:** use your own domain on static or CDN-backed hosting. Skip metered paywalls, email pop-ups, and login gates on technical posts. A front-page spike will crash an uncached dynamic page.
- **Shape of the wave:** a spike lasts `2–3` days. Durable links come from evergreen references and tested code.
- **Pre-publish screen:** before sharing a human-written post to Hacker News or Lobsters, run `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/check_post.py" --platform blog --file post.md` to run neural AI detection (`Pangram` v3, `GPTZero`, or local `desklib/ai-text-detector-v1.01`).

## Failure modes

- Marketing voice that fails the company-blog test.
- A "deep dive" that rehashes the official docs.
- Polished generic intros and bullet summaries with no scars.
- Vague or hyped titles over `80` characters.
