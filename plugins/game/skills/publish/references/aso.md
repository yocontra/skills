# App Store Optimization (ASO)

Treat ASO as a multiplier on every paid ad dollar. Higher store conversion rates lower
effective CPI for the exact same Instagram Reels ad, while ranking for high-intent
search terms compounds organic installs over time. Store character limits and locale
codes below are external platform facts (confirm current docs before shipping); keyword
strategy, experiments, and scripts are guidance to adapt per game.

For ad creative and paid UA, see [reels-ads.md](reels-ads.md),
[paid UA ops](paid-ua-ops.md), and [trailers and playables](trailers-and-playables.md).
This page owns **keywords, indexing, experiments, and `aso_lint.ts`**; for store copy
craft, release notes, and pixel-truth captions, see [ASO copywriting](aso-copywriting.md).
For visual specs, icons, logos, splash screens, captioned screenshots, headers, feature
graphics, and `md5:` Asset Library deduplication, see
[ASO assets and icons](aso-assets.md). For the game and store translation system, see
[game and store i18n](../../create/references/i18n.md).

## Contents

- [Keyword research, niche discovery, and intent mapping](#keyword-research-niche-discovery-and-intent-mapping)
- [Apple App Store metadata](#apple-app-store-metadata)
- [Google Play metadata](#google-play-metadata)
- [Conversion rate optimization and ad-to-store continuity](#conversion-rate-optimization-and-ad-to-store-continuity)
- [Experiments and API automation](#experiments-and-api-automation)
- [Optional pre-upload lint helper](#optional-pre-upload-lint-helper)

## Keyword research, niche discovery, and intent mapping

Build the keyword matrix before writing titles or capturing screenshots:

1. **Start from a niche thesis and null-result rule.** Write down 1–2 concrete player
   needs or genre queries before pulling rankings. If a niche returns too few active
   titles or flat demand, treat that as a real null result (tiny market or wrong query)
   rather than forcing a weak listing.
2. **Seed from three sources:** top 10 genre peers' titles/subtitles, App Store and
   Google Play autocomplete suggestions, and Apple Ads Search Popularity scores (for
   iOS). Group ideas into **4 intent buckets**: **Core** (genre/loop), **Problem**
   (offline, one-handed, quick break), **Feature** (co-op, controller, daily puzzle),
   and **Adjacent** (neighboring genres players also install).
3. **Score intent, noise, and difficulty.** Prioritize high-intent mid-tail game phrases
   (`offline tactical roguelike`, `cozy merge puzzle`, `one thumb arcade runner`) over
   saturated head terms (`puzzle`, `rpg`, `action`). Treat day-to-day rank swings of
   `<= ±5` positions as noise. Assign each term one verdict: **`target now`**,
   **`build toward`**, or **`skip`**, and include one brand-defense bucket.
4. **Run a 5-step competitor comparison.** For the top 3–5 peers, inspect: (1) core
   promise in title/subtitle/first shot, (2) monetization model, (3) rating momentum and
   complaint themes, (4) keyword gaps, and (5) visual identity at `60×60 pt`. End with
   **one positioning gap** your game owns. When benchmarking peer revenue, use
   **power-law tiers** (top, upper-middle, typical, floor) — never arithmetic means,
   which a few breakout hits skew wildly.
5. **Map every cluster to a field.** Assign top-volume intent terms to Title/Name, core
   differentiators to Subtitle / Short Description, remaining unique tokens to the hidden
   iOS keyword field or Google Play long description, and matching search clusters to
   Custom Product Pages (`CPP`s).
6. **Draft 3 metadata variants before locking.** Write a **`keyword-max`**,
   **`benefit-led`**, and **`balanced`** option with explicit `(N/30)` character counts
   for Name/Subtitle/Title, and make the **first 2–3 lines** of the long description an
   above-the-fold player hook before feature lists.

## Apple App Store metadata

| Field | Limit | Search weight | Rules |
|---|---|---|---|
| Name (Title) | `30 chars` | Highest | `Brand: Core Genre` or `Brand - Core Hook`; front-load highest-value term |
| Subtitle | `30 chars` | High | Secondary keywords + clear player promise; zero words repeated from Name |
| Keywords | `100 bytes/chars` | Medium (hidden) | Comma-separated, **no spaces after commas**, singular nouns, zero duplicates from Name, Subtitle, or Primary Category |
| Promotional Text | `170 chars` | Not indexed | Editable without binary review; refresh for updates, events, or social proof |
| IAP Name / Description | `30` / `45 chars` (some legacy docs cite `35`/`55`) | Name indexed | Name packs, passes, and promos with real player search terms; verify live ASC caps |
| In-App Events | Name `30`, Short `50`, Long `120` | Indexed | Max `15` approved / `10` published, up to `31` days; attach `9:16` (`1080×1920`) details image |

Exclude stop words (`the`, `and`, `for`, `of`, `with`), competitor trademarks,
other-platform marks (Guideline **`2.3.10`** — never mention Android or rival stores),
and pricing/ranking claims (`free`, `sale`, `best`, `#1`) from keywords — those waste
bytes and risk App Store Guideline 2.3.7 rejection. Treat `"app"` cautiously (usually
filler, unless live search-ad data shows a phrase like `"ghost app"` converts). For
UTF-8 scripts (`zh-Hans`, `zh-Hant`, `ja`, `ko`, `ar-SA`), track both character count
and UTF-8 byte length (check live App Store Connect validation when pushing, as ASC
has also been observed enforcing `100` *characters* rather than `100` bytes on some
non-Latin locales).

Additional Apple store facts (verify live docs for current caps and indexing behavior):
- **Expanded ASC metadata languages** — localize promising markets before rewriting code.
- **Up to `70` Custom Product Pages (`CPP`s)**, indexed in organic search when given
  unique keyword combinations.
- **Screenshot captions** are reported indexed in App Store search — use honest,
  readable player-intent phrases.
- **`SKStoreReviewController`** permits at most **`3` prompts per `365` days** per user.

### US 10-locale cross-localization matrix

The US App Store indexes your primary `en-US` metadata plus 9 secondary localizations
simultaneously, letting you rank for unique extra keywords without changing what default
US users see. Avoid repeating the same keyword across locales indexed in the same
storefront — repetition adds zero extra weight.

| Locale | Language | Indexed in US? | ASO use |
|---|---|---|---|
| `en-US` | English (U.S.) | Yes (primary) | Default visible listing and core US terms |
| `es-MX` | Spanish (Mexico) | Yes | US Hispanic intent and secondary keywords |
| `zh-Hans` | Chinese (Simplified) | Yes | Simplified Chinese US intent or overflow |
| `zh-Hant` | Chinese (Traditional) | Yes | Traditional Chinese US intent or overflow |
| `ru` | Russian | Yes | Russian US intent |
| `vi` | Vietnamese | Yes | Vietnamese US intent |
| `ko` | Korean | Yes | Korean US intent |
| `ar-SA` | Arabic (Saudi Arabia) | Yes | Arabic US intent (only Arabic locale ASC accepts) |
| `pt-BR` | Portuguese (Brazil) | Yes | Brazilian Portuguese US intent |
| `fr-FR` | French (France) | Yes | French US intent |
| `fr-CA` | French (Canada) | **No** | Targets Canada only; do not use expecting US indexing |
| `ja` | Japanese | **No** | Targets Japan storefront only; localize strictly in Japanese |

Localize for real search phrasing in each market rather than blind literal translation.
When Romance or related languages share cognates (such as `fantasmas` or `paranormal`),
swap one locale to a distinct native synonym to avoid wasting a US cross-index slot.

### Keyword-only US cross-index locales (`ru`, `vi`)

When almost all iOS installs come from the US, you can mark secondary US-indexed locales
such as `ru` and `vi` as `keywordOnly: true`: they hold only `name.txt`, `subtitle.txt`,
and `keywords.txt` with truthful overflow English search terms, while inheriting `en-US`
descriptions, promo text, screenshots, previews, events, and product copy at publish time.
Refuse any keyword duplicated across `en-US` and keyword-only locales.

### App Store vs Google Play locale-code map

The stores reject each other's locale tags. Map one app catalog explicitly:

| App locale | App Store Connect | Google Play | Common mistake |
|---|---|---|---|
| `en` | `en-US` | `en-US` | — |
| `es` | `es-ES`, `es-MX` | `es-ES`, `es-419` | ASC rejects bare `es`; Play prefers `es-419` for LatAm |
| `ja` | `ja` | `ja-JP` | ASC rejects `ja-JP` |
| `zh-Hans` | `zh-Hans` | `zh-CN` | ASC rejects `zh-CN` |
| `zh-Hant` | `zh-Hant` | `zh-TW` | ASC rejects `zh-TW` |
| `ko` | `ko` | `ko-KR` | ASC rejects `ko-KR` |
| `fr` | `fr-FR` | `fr-FR` | ASC rejects bare `fr`; `fr-CA` does not cross-index US |
| `de` | `de-DE` | `de-DE` | ASC rejects bare `de` |
| `it` | `it` | `it-IT` | ASC rejects `it-IT` |
| `pt-BR` | `pt-BR` | `pt-BR` | `pt-PT` is separate |
| `ar` | `ar-SA` | `ar` | The only Arabic locale on ASC is `ar-SA` |

## Google Play metadata

| Field | Limit | Rules |
|---|---|---|
| Title | `30 chars` | Brand + primary genre keyword |
| Short Description | `80 chars` | Core player fantasy, hook, and top secondary term; strongly weighted |
| Full Description | `4,000 chars` | Indexed by semantic NLP; weave target keywords naturally in the first 250 chars and section headings (~`2–3%` density max; no stuffing) |
| What's New | `500 chars` | Concise update hook (keep a separate `play_release_notes.txt` if App Store notes run longer) |
| Package ID | Permanent | Set `com.studio.corekeyword` before first upload; it cannot be changed |

Media and visibility rules:
- Upload up to **`8` screenshots per device type** (24-bit PNG, no alpha, `<= 8 MB`) at
  **`9:16` (`1080×1920` or larger)** to qualify for Play's large promotional
  placements; keep caption bands under `20%` of image height.
- Provide a **`512×512` PNG icon (`<= 1 MB`)** — Google applies a `30%` corner radius
  automatically — and a **`1024×500` feature graphic** with no alpha and no text; keep
  the focal subject clear of the center play button (when a promo video is attached) and
  side crops.
- Avoid emojis or `ALL CAPS` in the Play title or developer name.
- Use up to **`50` Custom Store Listings (`CSL`s)**, including churned-user targeting
  (`28d+` lapsed). Standard LiveOps/Promotional Content review takes **`4+` days**
  (`14+` days when seeking featuring).
- Provide true tablet captures for tablet slots — avoid uploading phone frames there.
- Keep Android Vitals well below demotion thresholds (`> 1.09%` crash, `> 0.47%` ANR,
  `> 5%` excessive partial wake locks over 28 days) or Play silently suppresses search
  visibility — see [live-ops and incidents](live-ops-and-incidents.md).

## Conversion rate optimization and ad-to-store continuity

Keywords earn impressions; visuals earn the tap. Roughly `70%` of store conversion weight
sits in the icon and first three screenshots.

- **Icon:** design one bold silhouette with high figure-ground contrast and no tiny text.
  Evaluate it at **`60×60 pt`** inside a mock search row next to your top 5 genre
  competitors, never alone on a blank canvas.
- **First 3 screenshots:**
  1. Core fantasy + gameplay moment with a bold `3–5` word outcome headline readable at
     thumbnail size.
  2. Core mechanic / decision loop showing what the player actually does.
  3. Escalation, boss, upgrade depth, or progression reward.
- **App Preview / Promo Video:** `15–30 s` native-resolution real gameplay. Frame 1 lit
  and moving, readable muted, matching the tone of the screenshots.
- **Ad-to-store continuity:** route each distinct paid creative angle (for example, boss
  combat vs base building) to a matching Apple **`CPP`** or Google Play **Custom Store
  Listing** whose hero screenshot mirrors the winning Reels hook.

## Experiments and API automation

- **Apple Product Page Optimization (`PPO`):** runs one experiment at a time. When
  creating a `PPO` test through the App Store Connect API, explicitly create treatment
  localizations for **every live locale** — the API omits them by default, leaving the
  test stuck at zero impressions. Never remove or rename an alternate icon bundled in the
  binary while an icon test runs.
- **Google Play Store Listing Experiments:** run a default experiment plus up to 5
  concurrent localized tests. Change one visual or copy variable at a time and run `7–14`
  days across full weekday/weekend traffic before promoting a winner.
- **Deduplicate Apple Asset Library uploads:** Apple retains reviewed media permanently.
  Tag uploads by content hash (`md5:`) and reuse existing assets across locales, `CPP`s,
  and In-App Events instead of re-uploading identical bytes.
- **Automate metadata and captures:** drive localized screenshots via deep links,
  `testID`s, clean demo saves, and public-player mode, then push via App Store Connect API
  / Fastlane (`deliver`, `supply`) — replacing slots cleanly rather than appending
  duplicates.
- **Localized IAP & subscription listings (`products.json`):** store product titles,
  benefit bullets, and descriptions in every locale directory and interpolate numeric
  limits or weekly grants directly from game config so stores never quote stale numbers.
- **Daily ASO readout (`aso:report` pattern):** pull deduplicated ASC Discovery &
  Engagement + Downloads Standard daily averages against a baseline window, iTunes Lookup
  ratings by storefront, top-200 directional search ranks from the iTunes Search API, and
  `store_review_prompt_requested` from PostHog.
- **Parity gates before release:** run offline `store:check` (every locale translated,
  fresh per-release notes, valid limits, no untranslated English leaks) and live
  `store:verify` (every locale has listing, screenshots, and products on both stores)
  before submitting to review.

## Optional pre-upload lint helper

`aso_lint.ts` is an optional helper to validate metadata JSON (or a Fastlane metadata
directory with `--dir`) before pushing to App Store Connect or Google Play:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/aso_lint.ts store-metadata.json --brand "My Game" --json
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/aso_lint.ts --dir ./fastlane/metadata --brand "My Game" --json
```

JSON schema:
`{ "brandTokens"?: string[], "ios"?: { [locale]: { name?, subtitle?, keywords?, promotionalText?, primaryCategory?, keywordOnly? } }, "android"?: { [locale]: { title?, shortDescription?, fullDescription?, releaseNotes? } } }`.

The linter checks `en-US` first (so base English tokens belong to `en-US`), auto-exempts
brand words shared across `>= 3` visible locale names (plus explicit `--brand` /
`brandTokens`), ignores common non-English prepositions (`de`, `la`, `do`, `et`) across
US cross-localization, skips `zh-Hans`/`zh-Hant` shared Hanzi collisions, warns (rather
than hard-failing) on `"app"`, reports both `chars` and `bytes` on keyword overflows,
validates Apple `30/30/100/170` and Android `30/80/4000/500` limits, catches bad locale
codes (`ja-JP` on iOS, `zh-Hans` on Play, `ar` instead of `ar-SA` on iOS), checks
`fr-CA` misuse, strict `shortDescription` claim guards (recommended quality check
alongside Play policy on titles/icons/graphics), em dashes, untranslated copy (honoring
`keywordOnly: true`), and description keyword stuffing.
