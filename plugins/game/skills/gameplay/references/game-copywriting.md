# In-game copywriting

Clear in-game copy disappears into play: players know what to do, what changed, and why
it matters in under a second. Everything here is guidance to adapt to your game's tone
and genre.

For localization architecture, `LocaleProfile`, ICU plurals, and CI parity, see
[game and store i18n](../../create/references/i18n.md). For HUD hierarchy and screen
layouts, see [Game UI](../../visuals/references/ui.md). For App Store and Play copy, see [ASO copywriting](../../publish/references/aso-copywriting.md).

## Contents

- [1-page voice bible](#1-page-voice-bible)
- [Microcopy rules](#microcopy-rules)
- [Surface-by-surface budgets and patterns](#surface-by-surface-budgets-and-patterns)
- [Number formatting and humanization](#number-formatting-and-humanization)
- [Localization and layout safety](#localization-and-layout-safety)
- [In-game copy QA pass](#in-game-copy-qa-pass)

## 1-page voice bible

Write one short voice sheet before filling string catalogs so menus, tooltips, errors,
and dialogue sound like the same game:

- **3 tone traits** (for example: *wry, crisp, atmospheric* or *warm, playful, brisk*).
- **3 anti-traits** (for example: *never snarky at the player, never corporate, never
  purple prose*).
- **POV and tense:** pick one rule per surface (for example, second-person imperative
  for buttons/hints, present tense for combat feedback, consistent formal/informal
  address per locale).
- **Canon noun glossary:** define every currency, stat, item class, and mechanic noun
  once in a shared glossary (`glossary.json`) and reuse it across UI, tutorials, store
  copy, and push notifications.
- **Anti-slop ban list:** cut *"Embark"*, *"Unleash"*, *"Epic"*, *"Immerse yourself"*,
  *"Oops! Something went wrong!"*, and em-dash stacks.

## Microcopy rules

1. **Verb first.** Buttons and prompts name the action immediately (`"Equip"`, `"Craft"`,
   `"Hold to seal"`), never vague labels (`"OK"`, `"Submit"`, `"Action"`).
2. **One decision per prompt.** Keep each dialog focused on one choice. Move lore and
   secondary rules behind an optional inspect icon or journal tab.
3. **Numbers before adjectives.** Say `"Slows 40% · 3 s"` instead of `"Significantly
   slows enemies for a brief time"`.
4. **Show, then name.** Teach with a live highlight or target icon before naming the
   mechanic. Never explain a control the player already knows.
5. **Respect player time.** Assume players read at most `50%` of words on a card and
   skip paragraphs entirely during action.

## Surface-by-surface budgets and patterns

| Surface | Target length | Pattern | Weak → Strong |
|---|---|---|---|
| Buttons & CTAs | `1–2` words | Action verb (+ cost/key) | `"Continue to Battle"` → `"Fight"` / `"Upgrade · 50G"` |
| FTUE / Onboarding hint | `<= 8` words | Action-gated prompt, fades on act | `"Welcome! Tap the glowing blue button to begin casting your first spell"` → `"Tap Frost to slow the swarm"` |
| HUD, badges & toasts | `1–3` words | Numeral-first, fixed width | `"You earned a great combo bonus!"` → `"×4 CHAIN!"` / `"+250G"` |
| Tooltips & upgrades | `1` mech line + `0–1` flavor line | Bold numbers first, flavor italic below | `"A mystical chalice steeped in moonbeams that helps keep guests calm."` → `"**+35% patience** on nearby tables\n*Brewed under the pale bell.*"` |
| Loss & retry screen | `1` short line | Show closeness + concrete next tweak | `"Game Over! Better luck next time."` → `"2 left at the gate. Try Frost on the bend."` |
| Empty state | `1` short line + `1` CTA | Say why it is empty + how to fill it | `"No items found"` → `"Your bag is empty. Clear Stage 1 to loot gear."` |
| Shop & paywall | Clear value + price | Config-interpolated numbers, honest dismiss | `"No thanks, I hate winning"` → `"Not now"` |
| Push notifications | `<= 40` title / `<= 90` body | Personal progress hook, zero guilt | `"We miss you! Come back now!"` → `"Your manor oven finished 3 batches"` |
| Errors & offline | Cause + safety + `1` action | Reassure progress is saved | `"Error 503"` → `"Connection lost. Your run is saved. [Retry]"` |

### Dialogue and narrative brevity

- Keep most game dialogue bubbles to **`1–2` short sentences** (`<= 140` chars on mobile)
  so faces, scenes, and speech pacing stay lively.
- Give characters distinct sentence rhythm and word choice instead of identical generic
  narration.
- On action scenes, reserve long lore for optional codex/journal pages so momentum never
  stalls.

### Ethical offer and retry copy

- Never shame players into paying or staying (no guilt-trip secondary buttons, fake
  countdown panic, or *"are you sure you want to lose your progress?"* traps when
  rewards are unaffected).
- Never advertise a win or progress gain on a net-negative outcome (match copy tone to
  the honest result; see [audio-haptic feel and reward](audio-haptic-feel-and-reward.md)).
- Interpolate prices, limits, and durations from live game config so copy never lies
  after a balance patch.

## Number formatting and humanization

Never render raw code numbers to players. Ban integers without digit grouping
(`125000`), raw floats (`3.4000000000000004`, `0.35`, `1.2500`), raw seconds or
milliseconds (`90000 ms`, `3720s`), `NaN` / `Infinity` / `-0`, and broken singulars
(`1 coins`, `1 coin(s)`).

Route every player-facing number through one shared locale-aware formatter
(`Intl.NumberFormat` or your engine's locale formatter honoring
`LocaleProfile.numberingSystem`; see [game and store i18n](../../create/references/i18n.md)):

- **Counts, scores, and currencies:** always apply locale grouping separators (`1,250`,
  `1 250`, `1.250`). Switch to compact humanized notation (`12.4K`, `1.2M`, `3.5B`, or
  locale equivalents like `1.2万`) when digits exceed a tight `HUD` slot; keep full
  grouped precision in detail, receipt, and shop screens where exact values matter.
- **Durations, timers, and cooldowns:** humanize to natural unit pairs for the scale
  (`2.4 s` for sub-`10 s` cooldowns, `42 s`, `2m 15s` or `02:15` for live clocks,
  `1h 20m`, `3d 4h`, and relative recency like `5m ago`) instead of raw seconds or
  milliseconds.
- **Percentages, multipliers, and deltas:** round intentionally (`+35%`, `1.5×`,
  `-12 HP`), strip trailing `.0` when exact (`2×` rather than `2.0×`), show explicit
  signs on deltas (`+4 ATK`, `-20%`), and normalize `-0` to `0`.
- **Ordinals, ratios, and plurals:** use localized ordinals (`1st`, `2nd`, `3rd`), clean
  ratios (`3 / 10`), and ICU plural forms (`1 coin` vs. `2 coins`).
- **Store prices:** always render the exact localized price string returned by the store
  SDK (`StoreKit`, `Google Play Billing`, `RevenueCat`), never hand-formatted currency
  symbols or math on raw micros.
- **Stability during animation:** pair formatted numbers with `tabular-nums` (or
  fixed-width digit sprites) and smooth roll-up formatting so ticking counters stay
  readable without layout jitter.

## Localization and layout safety

- **Budget `+35–40%` width** for text expansion in German, Russian, French, and Spanish.
  Avoid hard-coded pixel button widths tightly fitted to English labels.
- **Never concatenate fragments** (`"You found " + n + " " + item`). Use full-sentence
  ICU message formats for plurals, gender agreement, and locale number formatting so
  translators control word order.
- **Keep numeric counters tabular.** Pair short labels with `tabular-nums` (or
  fixed-width digit sprites) so ticking timers, scores, and prices never jitter UI rows.
- **Test with `pseudo_loc.ts`** (see [playtesting, LQA, and cert](../../test/references/playtesting-lqa-and-cert.md))
  to catch clipped, overlapping, or hardcoded strings before real translation starts.

## In-game copy QA pass

1. **1-second glance test:** flash each key screen (`HUD`, shop, loss, tooltip) for
   one second; confirm a newcomer reads the main action and cost immediately.
2. **Read-aloud rhythm check:** read dialogue, FTUE, and loss lines aloud; shorten any
   sentence you run out of breath on or stumble over.
3. **Worst-case layout check:** capture every modified screen with longest locale
   strings, max accessibility text scale, and narrowest mobile aspect ratio; fix any
   wrapping past `2–3` lines or overlap with world action.
4. **Glossary consistency check:** confirm every mechanic, currency, and button noun
   matches both the voice bible and your store listing copy.
5. **Number humanization check:** inspect `HUD`, shop, tooltips, timers, leaderboards,
   and results screens across edge values (`0`, `1`, `999`, `10,000`, `1,250,000`,
   fractional stats, and multi-hour timers) to verify zero raw floats, unformatted
   integers, raw seconds/ms, `NaN`/`-0`, or plural glitches.
