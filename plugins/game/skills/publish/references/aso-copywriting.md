# App Store and Google Play copywriting

Store metadata keywords decide who sees your game; store copy decides who installs it.
Platform character limits and policies below are external facts (verify live docs before
shipping). Voice, structure, and drafting patterns are guidance to adapt to your game.

For keyword matrices, US cross-localization, and `aso_lint.ts`, see [ASO](aso.md). For
icons, logos, splash screens, screenshots, and feature graphics, see
[ASO assets and icons](aso-assets.md). For the translation system and shared glossary,
see [game and store i18n](../../create/references/i18n.md).

## Contents

- [Voice and anti-cliché rules](#voice-and-anti-clich-rules)
- [Field-by-field craft and budgets](#field-by-field-craft-and-budgets)
- [Compliance and regional localization rules](#compliance-and-regional-localization-rules)
- [Copy QA audit before uploading](#copy-qa-audit-before-uploading)

## Voice and anti-cliché rules

Write concrete, sensory copy that shows what the player physically does in the first
five minutes.

- **Show a scene, not a slogan.** Prefer *"Your street is already haunted. Wipe the
  glass, see who is there"* over *"Embark on an epic paranormal adventure"*.
- **Lead with verbs and nouns.** Cut stacked adjectives (*"thrilling"*, *"immersive"*,
  *"unforgettable"*, *"mind-blowing"*, *"addictive"*) and filler intros (*"Welcome to"*,
  *"Are you ready to"*).
- **Cut robotic formatting.** Avoid em-dash stacks, exclamation fatigue, emoji walls,
  and repeating the same phrase across neighboring screenshots or paragraphs.
- **Pass the truth test.** Every claim must be visibly true in the first session of the
  shipped build. Never advertise cutscenes, modes, or seasonal content not live yet.

## Field-by-field craft and budgets

| Field | Apple App Store | Google Play | Job |
|---|---|---|---|
| Title / Name | `30` chars | `30` chars | Brand + highest-intent genre noun |
| Subtitle / Short Description | `30` chars | `80` chars | Core promise + secondary terms (zero repeats from Title) |
| Promotional Text | `170` chars | — | Timely hook editable without binary review |
| Long Description | `4,000` chars | `4,000` chars | Above-the-fold hook + scannable mechanic blocks |
| Screenshot Captions | `3–5` words | `3–5` words (`< 20%` height) | Story arc matched to visible pixels |
| What's New | `4,000` chars | `500` chars | Player-visible update value |
| In-app product Name / Desc | `30` / `45` chars promoted (`35`/`55` legacy) | `55` / `40×4` bullets, `80` short, `200` desc | Honest perk value with live config numbers |

### Title, Subtitle, and Short Description

Draft **three distinct options** before locking so you can compare tradeoffs explicitly
with `(N/30)` or `(N/80)` counts:

1. **`keyword-max`:** packs top-volume genre terms cleanly after the brand.
2. **`benefit-led`:** states the sharpest player fantasy in natural speech.
3. **`balanced`:** pairs one high-intent noun with an unmistakable hook.

Keep the brand token first (`Brand: Core Genre` or `Brand - Core Hook`) so search rows
stay scannable. Do not repeat words between Title and Subtitle on iOS — repetition
earns zero extra index weight. On Google Play, keep the `80`-char short description a
single-breath pitch rather than a comma list of keywords.

### Promotional Text (`170` chars, iOS)

Use Promotional Text as a live headline slot (editable without submitting a new binary):

- Maintain one **evergreen default** that names the core fantasy plus zero-friction
  proof (for example, *"No sign-up required. Open the map and start hunting."*).
- Swap in a **dated seasonal or event line** only while the feature is active, and
  restore the evergreen default the day the event ends so players never read stale
  dates.

### Long Description (`4,000` chars)

- **First 2–3 lines (above the fold):** hook the player before the "More" fold with
  the core scene, what makes the game different, and any friction reducer (*"No sign-up"*,
  *"Works offline"*, *"One-thumb play"*).
- **Scannable feature blocks:** follow with `5–9` short titled blocks (`1` concrete
  mechanic per block, `<= 3` lines each). Name real verbs and quantities (*"14 capture
  stages"*, *"39 campaign routes"*), not vague promises.
- **Natural keyword weaving:** place secondary phrases organically in headings and the
  first `250` chars on Google Play (`~2–3%` density max; never stuff bare keyword lists).
- **Footer:** include `Terms of Use (EULA)` and privacy links only where required by
  subscriptions or store policy.

### Screenshot captions (`3–5` words)

- **Story arc across slots `1–8`:**
  1. Core fantasy promise readable at `600 px` search-row width.
  2. Signature mechanic or decision verb.
  3. Escalation, boss, progression, or live world moment.
  4. Remaining slots: distinct modes, social/leagues, customization, or endgame.
- **Pixel-truth rule:** verify every caption word against the **actual pixels inside
  that exact card**. Never write *"Candlelit hall"* if the capture shows flat lighting,
  *"Winter gate"* without snow, or *"Boss battle"* when no boss is visible.
- **Zero echo and zero internal jargon:** never repeat the same filler phrase across
  neighboring cards (for example, echoing *"classic arcade action"* on three straight
  shots), and never print planning labels (*"Core Fantasy"*, *"Signature Mechanic"*) in
  badges.
- **Compact layout:** `<= 3` lines max (`< 20%` of image height on Google Play); match
  casing and display typography to the app's shipped brand identity.

### What's New / Release Notes

- Lead with the **1–3 player-visible changes** worth reinstalling or updating for in
  plain language. Avoid commit hashes, internal refactor names, or bare *"Bug fixes
  and performance improvements"*.
- Keep a separate concise `play_release_notes.txt` (`<= 500` chars) whenever App Store
  notes exceed Play's cap.
- Rewrite release notes **fresh in every supported locale** each release (check staleness
  against `en-US` in CI before shipping).

### In-app product and subscription copy (`products.json`)

- Store product titles, descriptions, and Play benefit bullets beside locale metadata.
- **Interpolate live numbers from game config** (for example `{limit}`, `{weekly}`,
  `{amount}`) formatted in each locale's number style so store listings never quote a
  reward or cap the app no longer honors.
- Verify current Apple (`30` name / `45` description for promoted in-app purchase and
  subscription display fields; confirm live ASC limits because older docs cite
  `35`/`55`) and Google Play (`55` name, `<= 4` benefits at `40` chars each, `80` short
  description, `200` description) caps before publishing.

### In-App Events and review replies

- Write event titles and short descriptions around **new, playable content** happening
  that month. Avoid recurring daily or weekly features that Apple rejects under
  Guideline **`2.3.13`** (*"does not introduce new features or content, or recurs too
  frequently"*).
- Reply to 1–4★ reviews like a human developer: acknowledge the exact issue, say what
  changed or is fixed (with version number when live), avoid canned apologies, and keep
  it to `2–4` plain sentences.

## Compliance and regional localization rules

- **Google Play policy and strict lint guard:** Play strictly bans ranking claims
  (`Best`, `#1`, `Top`), pricing claims (`Free`, `Sale`), and promotional text in the
  app title, icon, developer name, and graphic assets (screenshots, promo video). Keeping
  bare `Free` and hard CTAs (`Play now`, `Download`) out of the `80`-char short
  description is a conservative `aso_lint.ts` quality guard recommended alongside Play
  policy.
- **Apple Guidelines `2.3.7` and `2.3.10`:** keep metadata free of competitor
  trademarks, misleading ranking/price terms, and rival platform or store names (never
  mention Android in an App Store listing).
- **Never translate the brand token.** Keep the game's exact brand name and casing;
  localize only the descriptor beside it.
- **Match regional search vocabulary, not literal translations.** Distinguish
  `es-MX` / `es-419` (Latin America) from `es-ES` (Spain) with local player terms
  rather than copying one Spanish file verbatim.
- **Share one glossary across app and store.** Lock canon nouns (currencies, factions,
  key mechanics) in a shared glossary (`glossary.json`) so screenshots, listings, and
  in-game UI use identical terms in every language.
- **Arabic (`ar-SA` / `ar`) polish:** use clear gender-neutral plural phrasing when
  addressing the player, avoid letter tracking that breaks connected glyphs, and pin
  Western digits explicitly if product numbers or display fonts default to Arabic-Indic.

## Copy QA audit before uploading

1. **Pixel-vs-caption check:** open every final screenshot beside its caption and flag
   any promised detail not clearly visible in that image.
2. **Search-row read test:** scale screenshots to `600 px` wide and confirm every
   headline reads cleanly in under a second with zero clipping or line-4 wraps.
3. **Cliché and echo scan:** read all titles, subtitles, captions, and the first 3
   description lines aloud; cut any filler adjective, repeated noun phrase, or em dash.
4. **Automated lint:** run `aso_lint.ts` (and your repo's offline parity check) to
   verify lengths, locale codes, untranslated leaks, and duplicate cross-index tokens.
