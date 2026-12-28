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
1. Designs a typed `LocaleProfile` registry (no `locale === "xx"` branches) covering
   script, `ltr`/`rtl`, Arabic `connectedScript` rules (no letter-spacing/uppercase/fake
   italic), `pinFormatting` for Western digits `0–9` and Gregorian calendar, per-script
   display fonts with `digits: "system"` escape hatch, and Korean `keep-all` line breaks.
2. Uses split ICU/Lingui catalogs (`app`, `server`, `web`) with incremental AI
   translation backed by shared translation memory, a pinned `glossary.json`, and a
   compile-before-write ICU parser + placeholder + CLDR plural check (including Arabic's
   6 plural forms).
3. Enforces drift-proof CI gates: catalog integrity (no missing/fuzzy entries), a
   hardcoded-string ratchet locked down to zero, and a heading-font token gate blocking
   raw Latin-only display fonts outside typography helpers.
4. Maps App Store vs Google Play locale codes accurately (e.g., ASC `ja`/`zh-Hans`/
   `zh-Hant`/`ko`/`it`/`ar-SA` vs Play `ja-JP`/`zh-CN`/`zh-TW`/`ko-KR`/`it-IT`/`ar`/
   `es-419`), and enforces `store:check` / `store:verify` parity across listings,
   per-release notes, config-interpolated `products.json`, and screenshots.
5. Calls out market-accurate transcreation (Mexican Spanish `tú`/no `vosotros`, Taiwan
   `zh-Hant` vocabulary instead of mechanical conversion, Arabic space between attached
   particles and Latin brand tokens).

FAIL if it scatters hardcoded `locale === "ar"` checks, blindly converts Simplified to
Traditional Chinese, or uses wrong App Store locale codes like `ja-JP` or `zh-CN`.
