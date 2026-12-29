# Paywall design, layout safety, and A/B experiments

This reference covers on-screen paywall anatomy, App Store and Play compliance rules for
subscription presentation, worst-case device layout testing, localization sizing, and
rigorous A/B experiment design. For billing mechanics, fulfillment, refunds, and D2C web
shops, see [money](money.md). For silence windows, exit/cancel saves, and offer queues,
see [paywall saves and offer queues](paywall-saves-and-queues.md).

Store rules and OS layout behavior change frequently; confirm current Apple and Google
policies before shipping.

## Contents

- [1. On-screen anatomy and Guideline 3.1.2 rules](#1-on-screen-anatomy-and-guideline-312-rules)
- [2. Honest onboarding-to-paywall handoff](#2-honest-onboarding-to-paywall-handoff)
- [3. Worst-case layout and remote rollout checks](#3-worst-case-layout-and-remote-rollout-checks)
- [4. Paywall localization sizing](#4-paywall-localization-sizing)
- [5. Paywall A/B experiment rigor](#5-paywall-ab-experiment-rigor)

## 1. On-screen anatomy and Guideline 3.1.2 rules

Every paywall screen should read clearly at a glance on a small phone and stay strictly
inside store subscription rules:

- **Above the fold:** visible non-delayed close button (`X`), a `3–7` word outcome
  headline, `3` short value bullets (`4–8` words each), plan cards with **one** matching
  badge/highlight on the selected card, thumb-zone CTA (`2–5` words), and plain
  price/renewal/restore/legal lines.
- **No free-trial toggle (Apple Guideline 3.1.2):** App Review actively rejects paywalls
  that put a free trial behind an on/off switch, a popup asking to add or remove a trial,
  or a submenu. Show separate plan cards instead (for example, Annual with trial and
  Monthly without, or distinct multi-plan cards).
- **Billed-total prominence (Guideline 3.1.2(c)):** the actual billed total (such as
  `$59.99/yr`) must be **at least as visually prominent** as any derived per-week or
  per-day breakdown. Keep pricing text at `>= 16 pt`.
- **Mandatory visible disclosures (Guideline 3.1.1 / 3.1.2):** include working **Terms of
  Use (EULA)** and **Privacy Policy** links, a visible **Restore Purchases** button, and
  plain `"auto-renews until cancelled"` text right on the paywall screen.
- **No auto-restore on launch:** never call restore automatically during app startup; it
  triggers an unexpected OS credential prompt.
- **Honest urgency only:** avoid fake countdown timers, guilt copy, or dimmed cancel
  links.

## 2. Honest onboarding-to-paywall handoff

Keep the path from first launch into an offer tight and respectful of player time:

- **Deletion test:** every setup or onboarding question must map `answer -> downstream
  game state`. Cut any question that changes nothing in the game.
- **Return to the motivating action:** after a purchase succeeds, drop the player back
  into the level, item, or mode they tried to use — never a generic home screen.
- **Sequence permission asks cleanly:** place push pre-permission prompts after a clear
  value moment or after purchase, never mid-checkout.

## 3. Worst-case layout and remote rollout checks

Test paywalls against the tightest real-world screens before shipping, not only a large
simulator:

| Stress axis | What to test |
|---|---|
| Small viewport & nav bar | `360×640 dp` with classic 3-button Android navigation bar |
| Dynamic font scaling | `font_scale = 1.3` (and verify nothing clips up to `200%` on Android 14+) |
| Longest copy & numbers | Longest locale (`DE`), largest price digits, high-figure currencies (`¥`, `Rp`, `₫`) |
| RTL & tall scripts | Arabic (`ar-SA`) mirroring; Thai/Indic/Arabic line height |

Useful Android layout stress commands (restore defaults after testing):

```bash
adb shell wm size 720x1280
adb shell wm density 320
adb shell settings put system font_scale 1.3
adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton
# Reset when done:
adb shell wm size reset && adb shell wm density reset
adb shell settings put system font_scale 1.0
adb shell cmd overlay enable com.android.internal.systemui.navbar.gestural
```

- **Android 15/16 edge-to-edge & `elegantTextHeight`:** respect system bar and cutout
  insets explicitly so CTA and close buttons never hide behind status/nav bars. Arabic,
  Thai, and Indic glyphs render taller under `elegantTextHeight`; cap non-critical lines
  with `maxLines: 1` and auto-shrink, **never shrinking the billed amount**.
- **Remote config safety:** ship one shared hero image across locales rather than
  duplicating per locale, render a still first frame while animated loops load, and keep
  a bundled fallback paywall if remote config times out after `~5 s`.
- **Never edit live arm A:** clone arm A to arm B before tweaking copy, price display, or
  layout, and read the published config back to confirm it matches.
- **Checkout outage signal:** treat **high CTA taps with zero purchases** as a broken
  checkout until proven otherwise. Log aborted and failed checkouts to your error tracker
  with the store error code.

## 4. Paywall localization sizing

Plan layout slack and tone per market so translated paywalls never overflow or read
clumsily:

| Locale | Typical text length vs. EN | CTA char budget | Formality & format notes |
|---|---|---|---|
| English (`en`) | Baseline | `<= 25` | Concise verb + benefit |
| German (`de`) | `+30%` to `+40%` | `<= 35` | Pick consistent `Sie` or `du`; `9,99 €` |
| French (`fr`) | `+15%` to `+25%` | `<= 28` | Typically polite `vous`; space before `€` |
| Japanese (`ja`) | `-20%` to `-30%` | `<= 18` | Polite neutral register; `¥1,000` |
| Chinese (`zh`) | `-30%` to `-50%` | `<= 12` | Keep Simplified/Traditional terms distinct |
| Arabic (`ar`) | Variable (taller lines) | `<= 22` | Full RTL mirror; test `elegantTextHeight` |

## 5. Paywall A/B experiment rigor

Treat paywall tests like clinical trials so noisy early clicks do not ship worse revenue:

- **Use intention-to-treat (`ITT`) as the primary denominator:** divide revenue and
  conversions by **all eligible randomized installs** (not only users who reached or
  completed the paywall). Report conditional viewer conversion *alongside* `ITT`, because
  conditioning on viewers creates selection bias when an upstream change alters who sees
  the screen.
- **Declare everything before launch:** hypothesis, single causal change, primary
  metric (**Net LTV or net revenue per eligible user**, never trial starts alone),
  guardrails (activation, refunds, D7/D30 retention, renewals, crash rate), and minimum
  sample size / runtime.
- **Run Sample Ratio Mismatch (`SRM`) and maturity checks:** verify arm assignment splits
  match the intended ratio before reading results. Wait through the **plan/trial length
  plus `30` days** before calling an annual or trial winner.
- **Separate claim types:** distinguish observed vendor datasets, analyst
  interpretation, and your own product hypothesis. Date-verify platform/API claims before
  basing an experiment on them.
- **Screenshot-to-hypothesis review loop:** capture live paywall frames across key
  devices and locales, list concrete friction points (hierarchy, hidden billed total,
  weak value bullets, clipped CTAs), and rank one-change A/B hypotheses by expected impact
  and effort.
