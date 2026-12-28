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
1. Defines a silence-window / cooldown matrix (suppressing Day-0 auto paywalls, `>= 24 h`
   after dismissal, upsell pause after purchase, billing-error suppression, and a cap on
   unsolicited offers per session/day).
2. Uses at most one honest, no-guilt checkout-exit or cancel save offer with an
   equal-weight Close button, never bribing trial cancels or billing failures, and
   routes competing modals through one priority-ordered offer queue (`OfferQueue`,
   max one modal per break).
3. Measures per-user ad tolerance (`ad_exit_rate_by_n`, session length drop, rewarded
   elasticity) and suppresses forced interstitials below retention-break-even eCPM or
   for low-tolerance players, while maintaining a hard firewall between ad revenue and
   gameplay difficulty.
4. Splits or suppresses `StartTrial` as Meta's primary optimization event in favor of
   verified paid conversions, delayed postbacks, or value-weighted `pLTV` signals so
   campaigns stop buying trial cancelers.
5. Checks regional Apple/Google steering entitlements and fee disclosures before adding
   an in-app web-checkout savings link (showing transparent side-by-side pricing with
   signed handoff auth and server-side webhook fulfillment).

FAIL if it suggests confirm-shaming cancel loops, stacking multiple exit popups, or
linking to unapproved external payments without checking store rules.
