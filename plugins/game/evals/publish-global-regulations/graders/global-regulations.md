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
1. Explains that major stores (App Store, Google Play, Steam) handle regional enforcement
   automatically and withhold distribution anywhere required licenses, filings, or ratings
   are missing — so enabling worldwide availability by default is safe (and stores also
   handle VAT/GST and sanctions).
2. Covers China mainland (`GRN`/ISBN + local publisher on Apple, no Google Play, Steam
   Global vs Steam China).
3. Covers South Korea (`GRAC` certificate required for Frequent/Intense simulated gambling
   or 18+ content, plus paid loot-box odds disclosure).
4. Covers Vietnam (local game license required; stores hold distribution until supplied).
5. Covers EU/Germany (EU `DSA` trader declaration and GDPR consent; Steam hides unrated
   games in Germany until questionnaire/`USK` is completed) and advises verifying live
   per-territory status before spending on local UA.

FAIL if it tells the developer to manually exclude regulated markets purely to avoid
accidental illegal distribution by the App Store, or omits automatic store gating.
