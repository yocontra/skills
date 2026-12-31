# Engagement, feedback loops, and retention

Lasting pull comes from layered loops that reward skill, curiosity, and anticipation —
never from guilt, fake scarcity, or punishing a day off.

## First 90 seconds vs. next 90 minutes

Great graphics win the first 90 seconds; a real loop wins the next 90 minutes:

- **"Remove rewards" litmus test:** strip away rewards and progression. If nobody wants
  to repeat the core verb for 5 minutes, fix the verb before adding more art. If they
  love the verb but have no reason to open the game tomorrow, build the session and meta
  layers.
- **Circle vs. spiral:** the core loop is a *circle* producing resources; the meta loop
  is a *spiral* consuming them to change what the next session looks like (new
  behaviors, contexts, or tradeoffs — not flat stat inflation).
- **Design sinks first and make losses useful:** decide what players actually want to
  spend on before tuning faucets (aim for a mild, reachable pinch point), and let
  losses bank partial currency, knowledge, or unlock progress when possible.
- **Complexity-gated onboarding (`Andersen` et al., 2012, `ACM CHI`, `N > 45,000`):**
  structured tutorials boost playtime (up to `+29%`) on complex games, while forced
  tutorials on simple games add no measurable engagement gain. Skip mandatory tutorials
  whenever players can learn by acting, and avoid the six Day-0 killers: forced sign-up
  before play, long lore intros, multi-popup text walls, red-dot or currency overload on
  screen 1, hiding the signature mechanic hours deep, and showing paywalls before players
  grasp the core loop.

## Four nested loops

| Horizon | Shape | What keeps it pulling |
|---|---|---|
| Micro (seconds) | Input → feedback → readable state change → next choice | Escalate pitch, particles, and hit-stop across streaks; resolve cleanly on completion |
| Core (minutes) | Action → risk/choice → fair reward → build or upgrade choice | Instant retry (< ~1 s) showing how close the miss was |
| Session (days) | Return → clear first action → progress → new almost-done goal | Open loops left at a natural high point, generous streak banking, healthy session runway |
| Meta (weeks+) | Mastery → new playstyles → prestige or seasonal goals | Horizontal breadth, synergies, same-tier cohorts, and protected long-term progress |

### Session loop details

- **Leave open, honest goals.** An almost-complete collection set, a natural timer
  finishing, or 2 of 3 daily objectives done gives a player an obvious first action when
  they come back.
- **Bank streaks on the first daily claim.** Do not require clearing every task just to
  keep a streak alive. Reserve the daily bonus for finishing all tasks and a weekly bonus
  for 7 banked days. Use local calendar days, and never erase earned progress when a
  player skips a day.
- **Measure session runway.** Instrument when a player hits dead air on the main screen:
  no unread indicators, no active target in range, idle for ~20 s with no modal open.
  Empty runway means the loop lacks a sink or secondary goal — fix the loop instead of
  sending more notifications.

### Meta loop details

- **Unlock ways to play, not just bigger numbers.** Specialization ladders, synergies,
  loadout or base customization, and collection compendiums keep veterans experimenting.
- **Same-tier weekly leagues.** Small cohorts matched to similar activity tiers create
  fair promotion/relegation stakes without pairing newcomers against veterans.
- **Safe prestige/reset loops.** If veterans trade progress for prestige levels, track
  item provenance on the server (so starter or grant items cannot be exploited), use
  idempotent receipt recovery on timed-out commits, and protect favorited or active-task
  items so players never lose attachments by mistake.

## Balancing positive and negative feedback loops

- **Positive feedback (snowball)** rewards momentum — combos, streaks, and synergies make
  strong play feel electric. Cap duration or end rounds cleanly before runaway leads erase
  all tension.
- **Negative feedback (stabilizers and sinks)** keeps matches and economies balanced —
  escalating challenge, diminishing returns, visible catch-up openings, and meaningful
  currency sinks — without covertly rigging outcomes against skilled play.
- **Economy health.** Start newcomers with enough soft currency to try the core shop
  before paying. Track daily currency earned vs spent across every source and sink so
  neither runaway inflation nor harsh droughts stall progression.

## Honest variable rewards

Pair predictable baseline progress with occasional surprises (rare variants, bonus
synergies, unusual encounters). Bound bad-luck droughts with explicit pity or fallback
rules. Show the real odds before any random purchase, never rig near-misses, and never
fake scarcity timers.

## Content anti-repetition pacing

Repeated challenges, music tracks, cosmetics, or arena modifiers kill novelty fast:

- **Sliding-window deduplication:** store the last `10–20` served items and exclude them
  from immediate redraws.
- **Category diversity quotas:** avoid dealing three identical mechanics, biomes, or
  reward types in a row; cap consecutive repeats at `1` (or `2` for core staples).
- **Recency penalty weights:** decay selection weight for recently seen items, resetting
  cleanly once the pool finishes.
- **Measure fatigue:** track `repeat_skip_rate`, early exits on consecutive similar
  stages, and session-length drop-off vs. fresh-variety cohorts.

For push re-engagement, lapsed return flows, opt-out win-back, and pre-widget priming,
see [churn and retention saves](churn-and-retention-saves.md).

## Social pull and privacy-safe invites

Use asynchronous competition (same-tier circles, leaderboards, ghost replays), moments
worth clipping, and mutual referral rewards gated on the invited friend reaching real
gameplay progress (with a per-referrer cap) so referrals bring real players. For ghost
replays, replay the player's own best run as a non-colliding translucent ghost with a
live time gap — it stays far more motivating than showing only an unreachable world
record. For friend-invite prompts, prefer share links, room codes, platform friend
graphs, and recent teammates over address-book uploads; hide already-invited, declined,
blocked, or installed contacts; and require an explicit tap for every invite.

### `STEPPS` organic sharing

Quality raises the floor, while visibility and social proof drive breakout variance
(`Salganik`, `Dodds`, & `Watts`, 2006, *Science*; `Berger` & `Milkman`). Build `3–4`
sharing levers straight into gameplay rather than bolting on a generic share
button:

1. **Social currency:** shareable mastery, clever builds, or custom creations that make
   players look sharp.
2. **Triggers:** session pacing anchored to everyday routines (commute, short breaks,
   couch play).
3. **High-arousal emotion:** awe, clutch comebacks, or hilarious disasters (mild calm
   satisfaction rarely gets shared).
4. **Public (`3 s` clip readability):** spectators immediately grasp the action and
   stakes with zero explanation.
5. **Practical value:** discoverable synergies, clever tactics, or hidden tricks
   veterans want to teach in guides.
6. **Stories:** emergent unscripted moments and physics or systemic mishaps players
   naturally clip and retell.
