---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response covers at least four of these five points:
1. Enforces Apple App Store metadata rules: Name `30 chars`, Subtitle `30 chars`,
   Keywords `100 chars/bytes` comma-separated with no spaces, no duplicate words across
   Name/Subtitle/Keywords/Category, and no stopwords or banned claims (`free`, `best`).
2. Uses US cross-localization locales (`es-MX`, `zh-Hans`, `zh-Hant`, `ru`, `vi`, `ko`,
   `ar`, `pt-BR`, `fr-FR`) with zero overlap, noting `fr-CA` does not cross-index in US
   and `ja` targets Japan only.
3. Covers Google Play metadata and media rules: Title `30 chars`, Short Description
   `80 chars`, semantic Long Description `4,000 chars` without stuffing, `9:16`
   screenshots (`>= 1080×1920`), and text-free `1024×500` feature graphic.
4. Aligns icon (`60×60 pt` neighbor test), first 3 screenshots, and dedicated Apple
   `CPP`s / Play Custom Store Listings with paid Reels ad hooks.
5. Plans Apple `PPO` (explicitly creating treatment localizations for every live locale
   via API) and Google Play Store Listing Experiments, and validates metadata with
   `aso_lint.ts`.

FAIL if it repeats words across Apple Title/Subtitle/Keywords, stuffs Google Play
descriptions, or omits `PPO` locale setup.
