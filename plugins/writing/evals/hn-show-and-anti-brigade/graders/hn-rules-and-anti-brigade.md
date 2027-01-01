---
type: llm
---
This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if ALL of the following hold:
- Explicitly warns against sharing the direct `news.ycombinator.com/item?id=...` link to the newsletter and against asking coworkers to upvote (explaining discounted votes, the voting-ring detector, or demotion penalties).
- Suggests sharing the direct repo/article URL instead of the HN item URL when distributing externally.
- Drafts a plain, factual `Show HN:` title without marketing hype, superlatives, or exclamation marks.
- Writes a grounded, technical first comment (how it works, tradeoffs/limits, request for feedback) without inventing fake benchmark numbers.
- Notes that `Show HN` requires something readers can actually try without a sign-up wall or paywall.

FAIL if it encourages asking for upvotes, lets the direct HN item-link blast stand unchallenged, uses hype in the title, or fabricates metrics.
