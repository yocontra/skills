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
1. Calculates net margin after store fees, tax/VAT, and variable server/AI cost per
   active player before scaling paid acquisition.
2. Uses Monthly + Annual subscription tiers with Annual ~40–50% off 12× monthly, dynamic
   store prices, stipend granted after conversion (not trial), and an explicit price-test
   rollback rule plus `preserveCurrentPrice` / `basePlans:migratePrices`.
3. Designs ~4 monotonically increasing IAP pack tiers plus a one-time starter bundle for
   never-paid non-subscribers.
4. Sets deliberate purchasing-power-adjusted (`PPP`) regional pricing for Latin America
   and Southeast Asia (checking variable cost coverage and arbitrage).
5. Anchors the Steam edition to genre peers and replay value, using a modest 10–20% launch
   discount and saving deeper discounts for later sales.

FAIL if it ignores variable server/AI cost per player, relies solely on raw FX conversion
for emerging markets, or recommends permanent deep Steam discounts from launch.
