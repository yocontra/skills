# One-page system design

Map systems, mechanics, progression, and economies on single focused pages before or
while building. One page catches timing contradictions, dead-end loops, unreachable
objectives, and missing interaction rules faster than a sprawling design document.

## Contents

- [1. System index first](#1-system-index-first)
- [2. Page anatomy and choosing the right view](#2-page-anatomy-and-choosing-the-right-view)
- [3. High-leverage one-pagers](#3-high-leverage-one-pagers)
- [4. Cold-read validation](#4-cold-read-validation)

## 1. System index first

Do not dump a wall of design sheets at once. First return one compact index mapping
the whole game:

| ID | System | Single rule owned | Inputs / sends to (values + units) | Page question |
|---|---|---|---|---|
| `A` | Example: Timber supply | Cart caps output at `4` planks/h | `B` · planks/h | What limits the mill? |
| `B` | Example: Boat building | Each boat costs `8` planks | `C` · boats | How many boats fit the window? |
| `C` | Example: Fleet contract | `3` boats due by hour `4` | `D` · result | Can we launch on time? |

- **Give every rule one owner.** An edit to `A` then traces cleanly into `B` and `C`
  without duplicating numbers across pages.
- **Keep boundaries at hand-offs.** Merge rules that answer the same question; split
  where one system hands a value to another.
- **Draft only what is needed.** Produce one overview map for the whole game, or one
  page per selected system ID (citing unselected IDs by their row in the index).

## 2. Page anatomy and choosing the right view

Every one-pager needs six parts:

1. **Reader and revision date:** one audience (level designer, UI designer, tester) so
   the page stays focused.
2. **A precise question as the title:** turn "fuel balance" into "Can the pilot reach
   the lighthouse?"
3. **One main diagram:** sized for the single decision the reader needs to make.
4. **One concrete comparison:** hold everything still except one input across two cases.
5. **Explicit links and units:** label every value entering or leaving another system ID.
6. **One decision to test:** name the problem and the single change to try next.

Pick the diagram from the reader's verb:

| If the reader needs to... | Draw | Label |
|---|---|---|
| Decide | Flowchart | Both outcomes (`Yes` / `No`) |
| Notice | Storyboard | Player input above visible response + time budget |
| Travel | Time-and-space map | Leg time (`+min`) and cumulative total at each landmark |
| Track stock | Resource flow | Rates per unit time on arrows, capacity caps on nodes |
| Compare | Matrix | Every pair's resulting state |

## 3. High-leverage one-pagers

- **Branching progression timeline (bottom-up):** start at minute `1` at the bottom and
  read upward by elapsed time. Split parallel specialties into columns and draw arrows
  only for true prerequisites. Flag timing conflicts where a prerequisite arrives after
  the milestone that promises it.
- **Loops that change:** a circle of arrows hides what changed on pass two. Label the
  stored value each branch reads and writes, trace **two consecutive turns** from the
  starting state, and flag any state with no way back.
- **Entrance × exit routing:** when several screens (hub, quick play, editor) launch
  one shared activity, draw the activity once and carry an **origin tag** through every
  exit (`win`, `fail`, `cancel`). Separate return routing from reward rules, and check
  every `entry × exit` pair — including replay (no double reward) and editor preview
  (pays nothing, preserves unsaved edits).
- **UI state before/after + boundary check:** draw the screen before and after an
  action. Annotate trigger, saved value, preview vs. committed meter, and a disabled
  message with a **visible recovery step** (name what frees the slot, not just "full").
  Test below, at (`<=`), and above the exact limit, plus repeated input idempotency.
- **Fair attack to scale:** pair an overhead range diagram with an exact frame strip at
  target `FPS` (`reaction delay + movement frames + hit check + recovery`). Mark when
  the *visible* warning actually starts (animation before that cue gives zero warning),
  and test shifting the hit check a few frames earlier or right on the boundary.
- **Mission map, backward reachability, and time strip:** pair numbered acts on the map
  with optional lettered stops. Walk reachability **backward from goal to start** to
  catch keys locked behind their own gate and verify the return trip after spending
  keys. Align a time strip under forked routes to spot faster shortcuts that skip a
  required tool.
- **Resource chain to capacity:** trace one resource in one time unit from source
  through storage, transport, processing, output, and by-products. Calculate exact
  **time to capacity**, then switch off one link to reveal hidden stalls.
- **Two possible futures:** hold the starting map, budget, and camera identical across
  two competing strategies at three matched timestamps to check meaningful divergence
  and resource trade balance.
- **First-session storyboard without the hint:** lay out roughly `6` timed beats with
  input above visible response and a proportional duration strip. Remove the target
  hint in a later beat to verify players learned the verb instead of blindly tapping
  markers.
- **Threshold and branch upgrades:** state whether a number above an arrow means
  "spend" or "reach total," name the point owner, note carryover rules, compare equal-cost
  branches, and test below, at, and above each threshold so crossing grants benefits
  exactly once.
- **Roster matrix (`Areas × Roles`):** put one verb and silhouette in each cell. Mark
  deliberate gaps (`—`, such as safe practice areas — protect them) separately from
  open briefs (`?`), and flag repeated behaviors down a column.
- **Interaction matrix (`Actions × Targets`):** check same-type diagonals and
  **reversed pairs** (`A on B` vs. `B on A`). Distinguish `No change` (valid cast),
  `—` (invalid target), and `?` (undecided rule), and turn confirmed cells directly
  into tests. Collapse a full ordered recipe grid into a compact chart only when both
  visible output and future legal actions/bonuses match; keep the full lookup table for
  order-dependent exceptions.

## 4. Cold-read validation

Hand a fresh reader (or blind subagent) **only the one-pager** and its question — no
walkthrough and no narration. Ask them to trace the answer step by step while citing
each label or arrow.

- Stop at the first hesitation, wrong guess, or missing link.
- Separate **diagram fixes** (missing label, ambiguous arrow) from **gameplay fixes**
  (a key genuinely locked behind its own gate cannot be solved by redrawing an arrow).
- Update the revision date, re-check any linked system IDs whose inputs changed, and run
  a second cold read.
