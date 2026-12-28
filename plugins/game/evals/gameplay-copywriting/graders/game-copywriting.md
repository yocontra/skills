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
1. Establishes a `1`-page voice bible (tone traits, anti-traits, POV/tense rules, and shared canon noun glossary synced with store/i18n).
2. Applies verb-first microcopy budgets across surfaces (`1–2` word buttons, `<= 8` word action-gated FTUE hints, `1–3` word numeral-first HUD/toasts, `1–2` sentence mobile dialogue bubbles).
3. Formats tooltips and upgrades with **exact numbers first** and optional short flavor below instead of burying stats inside lore.
4. Covers honest, non-guilt loss/retry copy (closeness + concrete next move), ethical paywall dismiss copy (`"Not now"`, never dark-pattern shame buttons), and plain error/offline reassurance.
5. Budgets `+35–40%` width for localization expansion, uses ICU message formats (no string concatenation), `tabular-nums` for counters, and `pseudo_loc.ts` + worst-case scene QA.

FAIL if it suggests paragraph tutorials, shame-based dismiss buttons, string concatenation for plurals, or hiding mechanic math inside flavor prose.
