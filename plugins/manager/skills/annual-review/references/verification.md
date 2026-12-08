# Verification — every claim and every number

Run this pass before delivering any self-review or team rollup. Assume every impressive claim is wrong until a source confirms it.

## Claims: trace or cut

Every factual statement must trace to a project doc, README, PR crawl, status archive, or direct user statement. If it traces to nothing, cut it and tell the user why — never hedge an unverified guess to keep it.

Common traps to check:
- **Wrong stack:** confirm language/framework from the project README, not the repo name.
- **Aspirational partnerships:** only claim collaborations that actually shipped or happened.
- **Minor work dressed up:** drop small bug fixes, refactors, test-only changes, dependency bumps, CI tweaks, one-liners, doc typos, and icon swaps (or summarize a cluster by the capability it added).
- **Inflated scale:** cite verified figures or omit.

## Numbers: recount with the search API

- **PR counts:** recount **merged only** (`is:merged`, never opened) via the uncapped search API and exclude bots:

  ```bash
  gh api -X GET search/issues \
    -f q="type:pr author:$LOGIN is:merged merged:<YYYY-MM-01>..<YYYY-MM-last-day>" \
    --jq .total_count
  ```

- **User-provided live figures** (users, jobs/day, adoption): keep them labeled `"confirm this is current"`.

## Wording and attribution

- Use `"created"` instead of `"invented"`, `"pioneered"`, or `"revolutionized"`.
- Leave self-review ratings blank; never grade ICs in a team rollup.
- Attribute honestly (`"worked with security on approval"` rather than `"got us approved"` when shared; `"helped <name>"` when supporting).
- Keep manager tenure honest (a few months is an early track record).
- Check for zero em dashes, no buzzwords (`pivotal`, `landscape`, `groundbreaking`), and no counts standing in for outcomes.
