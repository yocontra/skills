# Adaptive difficulty, fair play, and bot transparency

Public mobile-game analyses (`Block Blast`, `Clash Royale`) show how aggressively top
titles shape piece deals, matchmaking, and bots around revenue and retention. This guide
separates **fair, player-first tuning** from **deceptive rigging** that violates store
rules, breaks player trust, or invites regulatory scrutiny.

## 1. Ethical adaptive difficulty (`DDA`) contract

Treat adaptive difficulty as a way to keep challenge near a player's skill edge, never as
a covert monetization lever.

- **Allowed inputs:** current run/level state, recent attempt count, failure streak on
  the current stage, time-to-move, optional accessibility or assist toggles, and explicit
  player-selected difficulty.
- **Hard denylist (firewall):** never feed ad `eCPM`, `ILRD`, ad-completion history,
  revive-accept rate, `IAP` spend history, subscription status, or server labels like
  "death-tolerant" into piece generators, enemy stats, RNG odds, or matchmaking.
- **No forced-death generators:** never run exhaustive searches to deal unsolvable hands
  or impossible boards just because a high-value rewarded ad is loaded or a player passed
  a personal-best margin.
- **No hidden punishment for skill or speed:** avoid throttling competent players with
  harder RNG simply for clearing quickly or nearing a high score without an explicit,
  visible mode or tier rule.
- **Rules before ML:** start with small, auditable deterministic rules (for example,
  gentle relief after two or three consecutive early losses). Do not deploy opaque
  on-device gradient-boosted trees or bandit timers until you have verified large sample
  sizes, strict fairness audits, and clear player benefit.

## 2. Dynamic solvability and fairness invariants

Static level validators alone do not protect endless or deal-based games.

- **Dynamic hand/deal solvability:** for block, card, or match-3 generators, assert in
  unit tests that at least one valid move permutation exists whenever the board is not
  genuinely near capacity. Log the ratio of unsolvable deals per `1,000` turns across
  build versions.
- **Symmetric rating math:** keep Elo/trophy gains and losses symmetric within a skill
  bracket (`K-factor` must not quietly drop wins to `+5` and losses to `-30` solely to
  force upgrades or spending before letting a player progress).
- **Same-bucket matchmaking audits:** compare opponent strength, win rate, and deck or
  gear delta inside identical rating/progression buckets. Investigate any sudden jump
  that correlates with loss streaks or spending tiers.

## 3. Disclosed bots and telemetry separation

Filling empty multiplayer queues with AI is reasonable; disguising bots as paying or
cosmetic-wearing humans to steer trophy climbs or spending is deceptive.

- **Label bots clearly:** use an honest visual badge or name indicator when filling
  casual or onboarding queues. Do not spoof random shop skins, clan tags, or emotes to
  imitate human opponents.
- **Keep bots out of balance and meta telemetry:** tag every match with `is_bot_opponent`
  and exclude bot games from human-vs-human win rates, card/weapon balance charts, and
  public leaderboards so designers do not balance around bot behavior.
- **Disclose matchmaking rules:** avoid inflating progression silently with high bot
  ratios after losing streaks or skewing bot frequency upward per extra upgrade level.

## 4. Honest slump mercy

Fair relief protects retention without faking outcomes:

- **Soft onboarding & slump assist:** offer a transparent, capped assist after repeated
  misses (such as highlighting an available hint, offering a once-daily free second
  wind, or softening early-stage pacing before players quit in frustration).
- **Visible mercy:** explain why relief appeared (for example, "Free second wind — 1 of 1
  today") rather than secretly altering board odds behind the scenes.

## 5. Regulatory and store-review boundaries

- **App Store `2.5.2` (dynamic code):** do not ship encrypted or obfuscated OTA scripts
  that mutate core gameplay rules, odds, or monetization behavior outside App Review.
  Keep remote config strictly to reviewed, bounded tuning parameters.
- **Deceptive-design & consumer-protection risk:** undisclosed bots, secret revenue-tied
  deaths, and odds skewed by spend expose titles to FTC/CMA/DSA scrutiny, mass negative
  reviews, and store removal.
- **Track fairness alongside retention:** monitor unsolvable-deal rate, win rate by
  progression delta (excluding bots), `D1/D7` retention on slump-assist holdouts, and
  player-reported "unfair" review clusters.
