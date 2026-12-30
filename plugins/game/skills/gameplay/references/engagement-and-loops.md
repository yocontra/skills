# Engagement, feedback loops, and retention

Lasting pull comes from layered loops that reward skill, curiosity, and anticipation —
never from guilt, fake scarcity, or punishing a day off.

## First 90 seconds vs. next 90 minutes

Great graphics win the first 90 seconds; a real loop wins the next 90 minutes (see
[@jasteinerman](https://x.com/jasteinerman/status/2137911043787468819)):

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

## Push re-engagement that earns its slot

- **Measure lift, not open rate.** Open rate counts players who would have returned
  anyway. Measure incremental app opens within ~2 hours against an unpushed baseline
  window and rank push types by lift. Retire fixed-clock broadcast bells that produce
  opens with zero lift.
- **Daily budget and priority.** Cap re-engagement pushes (for example, at most 2 per
  24 h), ranked by lift. Exempt player-expected appointment alerts (ready rewards,
  direct social replies) so generic nudges never crowd them out.
- **Local quiet hours.** Clamp re-engagement sends to daytime hours (for example,
  09:00–21:00 user-local) and defer out-of-window rows instead of dropping them. Fall back
  from timezone to approximate location when GPS permission is denied.
- **New-player reserve and feature gating.** Reserve the first ~3 days of push budget for
  the core onboarding loop, and never push about a secondary feature (such as a home base
  or crafting queue) to a player who has never opened it.
- **True reach and clean send logs.** Split OS `authorized` (visible banners) from iOS
  `provisional` (silent Notification Center delivery) and `denied`. Clear dead tokens
  from delivery receipts. Log sends in an append-only table rather than a mutable inbox
  table whose rows vanish when engaged players dismiss them.

## Social pull without forced multiplayer

Use asynchronous competition (same-tier circles, leaderboards, ghost replays), moments
worth clipping, and mutual referral rewards gated on the invited friend reaching real
gameplay progress (with a per-referrer cap) so referrals bring real players. For ghost
replays, replay the player's own best run as a non-colliding translucent ghost with a
live time gap — it stays far more motivating than showing only an unreachable world
record.
