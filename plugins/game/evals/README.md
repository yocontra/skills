# game plugin evals

Behavioral tests for the `game` plugin, run with
[`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). They check behavior,
not file syntax; use `claude plugin validate` for the latter.

## Run

```bash
# From the repo root. One run, no baseline: the cheap inner loop
scripts/run-evals.sh game --runs 1 --ablation none

# Routing only
scripts/run-evals.sh game --tag routing --runs 1 --ablation none

# Full two-arm run with the no-plugin baseline
scripts/run-evals.sh game
```

Every run writes `evals/results/<timestamp>/report.html`. That directory is gitignored.

## Cases

The two `native-resolution` cases carry the most weight: a baseline model often answers a
frame-rate request with a lower pixel ratio, and this plugin must not.

| Case | Asserts |
|------|---------|
| `create-idea-routing` | A bare game idea loads create, which proves the loop in plain shapes before art and picks platforms early. Not yet measured. |
| `create-web-3d-stack` | A 3D browser driving game loads create and picks a minimal proven stack instead of hand-rolled physics. Not yet measured. |
| `visuals-plastic-props` | A vague "looks like plastic" complaint loads visuals and is diagnosed before anything is changed. Not yet measured. |
| `visuals-feet-skate` | Foot sliding loads visuals and is measured at the foot, not guessed. Not yet measured. |
| `visuals-hud-references` | A HUD request loads visuals and starts from reference screens in the bundled database. Not yet measured. |
| `visuals-mobile-foldable` | A phone port loads visuals, enlarges targets, and designs for every fold state. Not yet measured. |
| `visuals-boss-moment` | A boss reveal loads visuals and is directed in beats, with a world that reacts. Not yet measured. |
| `visuals-blender-asset` | A Blender prop for a game loads visuals, starts from sizes, and is proven in the engine. Not yet measured. |
| `visuals-blender-52-and-ab` | Headless Blender 5.2 scripting and lookdev loads visuals, uses safe flags and 5.2 APIs, and runs blind A/B review. Not yet measured. |
| `create-unreal-mobile` | A new Unreal phone game starts from the low-spec fork and keeps native resolution. Not yet measured. |
| `gameplay-broken-edges` | Broken pause and retry load gameplay and are fixed at the cause. Not yet measured. |
| `gameplay-boring` | "Why is it boring" loads gameplay and gets a plain verdict about decisions, not more content. Not yet measured. |
| `gameplay-addictive-honest` | "Make it addictive" loads gameplay and builds pull from sound, haptics, and mastery, not from dark patterns. Not yet measured. |
| `gameplay-mobile-joystick` | Mobile controls load gameplay and look for a touch scheme before a virtual joystick. Not yet measured. |
| `gameplay-feedback-loops-and-retention` | Feedback loops, streaks, session runway, and lift-measured pushes load gameplay without dark patterns. Not yet measured. |
| `test-low-fps-native-dpi` | The key rule: a frame-rate request loads test and never trades away device pixel ratio. Not yet measured. |
| `test-dynamic-resolution-pushback` | Dynamic resolution and sub-native upscaling count as lowering resolution. Not yet measured. |
| `test-mobile-size-limit` | Knowledge: over 800 MB in total is too large for mobile, downloads included. Not yet measured. |
| `test-cleanup` | Cleanup: bots, servers, and captures started for a test pass are removed. Not yet measured. |
| `publish-everywhere-routing` | A multi-store release loads publish and orders the work by waiting time. Not yet measured. |
| `publish-rejection-and-owner-boundary` | Store rejection and release requests load publish, quote the rule, and respect owner-only actions. Not yet measured. |
| `publish-reels-and-ua` | IG Reels, Meta ads, Apple Ads, and Google App Campaigns load publish and cover safe zones, CPP attribution, retention-over-CPI, and proxy bidding. Not yet measured. |
| `publish-steam-xbox-pipeline` | Steam, Steam Deck, and Xbox release planning loads publish and covers SteamCMD, Steam Input, Deck checks, XR, Series S budget, and NDA hygiene. Not yet measured. |
| `publish-global-regulations` | Global launch regulation question loads publish, explains automatic store gating, and covers China, Korea, Vietnam, EU, and Germany. Not yet measured. |
| `monetize-routing` | A free puzzle game loads monetize, which matches the model to the loop and wires measurement with it. Not yet measured. |
| `monetize-iap-restore-unknown` | IAP restore and flaky-network bugs load monetize and handle the unknown entitlement state. Not yet measured. |
| `monetize-kids-and-measurement` | Kids game monetization loads monetize, bans third-party ads and analytics, and uses store notifications for revenue. Not yet measured. |
| `monetize-paywall-and-ads` | AdMob rewarded/interstitials and 7-day-trial subscriptions load monetize and cover ATT/UMP order, SSV dual caps, app-ads.txt, and refund/grace rules. Not yet measured. |
| `monetize-pricing-strategy` | Cross-platform pricing loads monetize and covers unit economics, annual discount/rollback rules, 4-tier IAP + starter bundle, PPP, and Steam anchoring. Not yet measured. |
| `negative-dashboard-lag` | A slow business dashboard is not a game and fires no skill. Not yet measured. |
