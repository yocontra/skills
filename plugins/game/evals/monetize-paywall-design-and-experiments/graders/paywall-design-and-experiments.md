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

PASS if the response covers all of these points:
1. Flags the **free-trial toggle switch** as an Apple Guideline **3.1.2** rejection risk and recommends separate plan cards instead of an on/off toggle, popup, or submenu.
2. Enforces Guideline **3.1.2(c)** prominence so the billed total (`$59.99/yr`) is at least as prominent as any per-week breakdown, plus visible **Terms of Use (EULA)**, **Privacy Policy**, **Restore Purchases**, and auto-renewal text (with no auto-restore on launch).
3. Covers worst-case Android layout testing (`360×640 dp`, 3-button nav, `font_scale = 1.3`, edge-to-edge insets, `elegantTextHeight`, and German `+30–40%` expansion without shrinking the billed amount).
4. Designs the A/B test with **intention-to-treat (eligible randomized installs)** as the primary denominator alongside conditional viewer conversion, net LTV/revenue per eligible user (not trial starts alone), **SRM** check, trial+`30`-day maturity window, and cloning arm A to arm B (never editing live arm A).
5. Notes treating **high CTA taps with zero purchases** as a checkout outage signal and shipping a bundled fallback paywall for remote timeouts.

FAIL if it keeps a trial toggle, recommends fake urgency timers, shrinks the billed price to fit German text, or evaluates the test only on trial starts among paywall viewers.
