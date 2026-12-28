# Lifecycle surfaces, opt-out win-back, and pacing

High-retention apps win on the quiet surfaces around the core loop: what returning
players see after weeks away, how they recover when notifications are off, how content
avoids feeling stale, and when simple rules beat ML.

For bounce detection and single-session saves, see
[churn and retention saves](churn-and-retention-saves.md). For fairness and ethical DDA,
see [adaptive difficulty and fair play](adaptive-difficulty-and-reengagement.md). For
keeping onboarding-to-paywall handoffs honest, see
[paywall design and experiments](../../monetize/references/paywall-design-and-experiments.md).

## 1. Multi-week lapsed-user return flow

When a player returns after `14+` days away, the worst mistake is greeting them with a
pile of stale notices, broken-streak shame, and store popups.

| Do show first | Suppress / hide on first return screen |
|---|---|
| Immediate resume button back into the core loop | Unread badge walls and weeks of expired event notices |
| One concise "Welcome back" catch-up card (what changed, optional free grace) | Shaming "Your 24-day streak broke!" modals |
| Gentle 60-second refresher or safe warm-up move if mechanics changed | Auto-launched paywalls, bundle carousels, or rating prompts |
| Clear next milestone achievable in the current session | Stacked tutorials for features they already unlocked |

Wait until the player finishes at least one happy action or session before reintroducing
optional live-ops cards or offers.

## 2. Winning back notification opt-outs

Never spam the OS permission dialog (on iOS you only get one shot anyway). When OS push
permission is `denied`:

- **Anchor to real value:** show an optional in-game toggle or banner only right after a
  moment the player cares about (joining a co-op lobby, starting a turn-based match,
  claiming a daily reward, or waiting on an upgrade timer).
- **Deep-link cleanly:** explain in one sentence what alert they will get, then open
  system notification settings only on an explicit tap.
- **Cap re-prompts:** wait at least `14–30` days (and `>= 3` sessions) between soft
  reminders, and permanently stop asking after two dismissals.
- **Fallback channels:** rely on lightweight in-app inbox notes, app-icon restraint (no
  fake red dots), or opt-in email/calendar links for PC and web communities.

## 3. Home-screen widgets and pre-widget priming

Ask to add a widget only *after* a player has a meaningful streak, timer, daily puzzle,
or friend lobby worth glancing at:

- **Pre-prime before system sheets:** show a single compact preview of what the widget
  displays and why it saves taps (for example, today's unsolved puzzle or ready chest).
- **Keep it honest and quiet:** never trigger fake urgent widget states just to drive
  opens; refresh on meaningful state changes rather than polling aggressively.

## 4. Content, feed, and challenge anti-repetition pacing

Repeated challenges, music tracks, cosmetics, or arena modifiers kill novelty fast:

- **Sliding-window deduplication:** store the last `N` served items (for example, last
  `10–20` daily challenges, bonus events, or tip cards) and exclude them from immediate
  redraws.
- **Category diversity quotas:** avoid dealing three identical mechanics, biomes, or
  reward types in a row; cap consecutive repeats at `1` (or `2` for core staples).
- **Recency penalty weights:** multiply selection weight by a decay factor based on how
  recently an item appeared, then reset cleanly once the player exhausts the pool.
- **Measure fatigue:** track `repeat_skip_rate`, early exits on consecutive similar
  stages, and session-length drop-off vs. fresh-variety cohorts.

## 5. Privacy-safe friend-invite ranking

When ranking suggested invites (co-op lobbies, leaderboards, referrals):

- **Minimize contact access:** prefer share links, room codes, platform friend graphs
  (Game Center, Play Games, Steam), and recent teammates over full address-book uploads.
- **Rank by real likelihood:** weight mutual play, recent interaction, and shared game
  mode ahead of stale contacts.
- **Suppress noise:** hide contacts who were already invited, declined, blocked, or
  already installed the game.
- **Never auto-invite:** require an explicit player tap for every outgoing invite, and
  disclose mutual referral rewards clearly.

## 6. Deterministic rules vs. ML decisions

Prefer transparent, testable rules until data volume genuinely justifies ML:

| Condition | Use deterministic rules | Consider calibrated ML |
|---|---|---|
| Daily active users / events | `< 10k` DAU or early launch | `>= 50k` DAU with clean, verified labels |
| Cold start & edge cases | New game, new country, new SKU | Mature cohorts with stable baselines |
| Latency & bundle budget | Instant on-device zero-cost logic | Server or lightweight model verified offline |
| Auditability & compliance | Store review, pricing, fairness checks | Strict holdouts, feature allowlist, no dark-pattern labels |

Always ship a deterministic fallback behind any model and keep a clean `5–10%` holdout
to prove the model beats simple rules on retention and player trust.
