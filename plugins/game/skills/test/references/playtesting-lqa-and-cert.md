# Playtesting protocols, visual LQA, and console certification QA

Automated bots catch crashes and dead ends; they cannot tell you where humans get
confused, where localized UI clips, or where a console store fails certification. Treat
these checklists as practical guidance adapted to your target platforms.

For bot harnesses and headless capture, see [QA harnesses](qa-harnesses.md). For i18n
catalog architecture, see [game and store i18n](../../create/references/i18n.md).

## 1. Structured human playtesting

Run functional, visual, frame-pacing, and thermal device checks automatically first via
`adb` (physical Android or emulator), iOS Simulator (`simctl` / `xc-mcp`), and **Xcode
Device Hub + `xcrun devicectl`** (actual hardware iPhone). Reserve human testers for
blind UX confusion, physical grip comfort, haptic/audio feel, and emotional fun.

- **Match testers to the question.** Use fresh "blind" testers who match your target
  genre (plus a few non-genre newcomers) for FTUE and readability tests; run repeat
  longitudinal sessions for retention, economy, and endgame balance.
- **Write 2–3 testable hypotheses first.** (For example: *"Players discover the dash
  dodge on room 2 without a popup"*, *"Nobody misses the shop exit button."*)
- **Facilitate cleanly:**
  - **Silent observation (best for mobile/arcade FTUE):** watch without hints and see
    where they pause, mis-tap, or quit.
  - **Think-aloud (best for puzzle/strategy):** ask them to narrate what they expect
    before clicking, without defending your design or leading them toward the answer.
- **Log timestamped friction:** record exact clip timestamps for confusion, mis-taps,
  missed telegraphs, repeated deaths, UI hunts, and quit urges. Correlate sessions with
  telemetry funnels and death heatmaps.
- **Ask non-leading debrief questions:** *"What did you think your goal was?"*, *"Which
  part felt unfair or confusing?"*, *"Would you open this again tonight, and why?"* —
  avoid *"Did you like the art?"*. Trust observed behavior over polite compliments.

## 2. Visual localization QA (pseudo-localization)

Catch clipping, concatenation bugs, missing glyphs, and broken RTL layouts *before*
paying for human or AI translations by running a pseudo-localized build first.

Optional helper (`pseudo_loc.ts`):

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/pseudo_loc.ts ./locales/en.json \
  --expand 0.35 --out ./locales/qps-ploc.json --json
# Test RTL mirroring without real Arabic copy:
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/pseudo_loc.ts ./locales/en.po \
  --expand 0.35 --rtl --out ./locales/qps-rtl.po --json
```

It preserves `{icu}`, `{{mustache}}`, `%s`/`%1$d`, and HTML/XML tags while wrapping
visible text in `[...]` brackets, accented tall glyphs, and `~+35%` padding. Sweep every
key screen and inspect for:

- **Bracket loss:** missing `[` or `]` means text truncated or overflowed its container.
- **Unbracketed English:** hardcoded strings bypassed the i18n catalog.
- **Concatenation breaks:** broken grammar or floating punctuation when sentences split.
- **RTL mirroring & glyph boxes:** flipped icons/progress bars where directional, intact
  mixed Latin/digit ordering, and crisp fallback fonts for CJK and Arabic.
- **Localized VO/subtitle sync:** ensure longer languages (German, Spanish, Russian) fit
  subtitle durations and do not spill past cutscene beats.

## 3. Console and cross-platform certification QA (XR / TRC / Lotcheck)

Test these edge cases early — they account for most avoidable Xbox XR, PlayStation TRC,
and Nintendo Lotcheck failures (inspect current platform portals via signed-in harness
browser for exact wording — see
[browser automation ladder](../../publish/references/browser-automation.md)):

- **Mid-session account / profile changes:** sign out or switch active controller/user
  while saving, loading, inside a shop overlay, or mid-match. No data corruption, no
  leaking user A's save/entitlements into user B's slot.
- **Child accounts & parental controls:** test restricted profiles (multiplayer off,
  UGC/chat blocked, store disabled) and confirm features fail gracefully with neutral
  platform messaging instead of hanging or bypassing controls.
- **Storage full & corrupted saves:** simulate zero free space and truncated save files;
  surface clear recovery options without silently deleting valid progress or crashing.
- **Sleep, suspend, and Quick Resume:** resume after long sleep, clock jumps, and stale
  auth/store tokens; refresh tokens silently, pause simulation cleanly, and verify audio
  recovers without distortion or muting.
- **Terminology and regional button roles:** match exact platform button names and
  iconography (`Options`/`Share`/`Menu`/`+`), confirm/cancel conventions by region
  (Nintendo right-button confirm vs PlayStation/Xbox conventions), and required legal
  screens.
- **Cold-boot and responsiveness:** confirm interactive splash/loading feedback within
  platform startup limits (no silent black screens during shader compile or asset load).
