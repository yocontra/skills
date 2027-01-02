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
| `create-architecture-and-saves` | Architecture, lifecycle, and cloud-save design loads create and covers headless sim/UI separation, fixed timestep, async disposal, A/B atomic saves, and conflict merges. Not yet measured. |
| `create-i18n-setup` | Multi-language game + store i18n setup loads create and covers typed `LocaleProfile`, RTL/Arabic rules, split catalogs, AI translation memory/glossary/ICU checks, and CI ratchet + store parity. Not yet measured. |
| `create-multiplayer-scaling` | Multiplayer tier selection loads create and covers offline-first cost bias, Cloudflare Workers + Durable Objects for `<= 32`-player/tile lobbies with Wasm physics, DO footguns, and MMO sharding/COGS guidance. Not yet measured. |
| `create-portfolio-flywheel` | A 4-games-a-month studio flywheel loads create and covers shared chassis, compact AAA bar, weekly cadence, Kill/Scale gates, and doubling down on winners. Not yet measured. |
| `create-web-3d-stack` | A 3D browser driving game loads create and picks a minimal proven stack instead of hand-rolled physics. Not yet measured. |
| `visuals-plastic-props` | A vague "looks like plastic" complaint loads visuals and is diagnosed before anything is changed. Not yet measured. |
| `visuals-blind-vote-drift` | A game that turned harsh after many blind wins loads visuals and gets judge calibration, reference pictures, and a comparison with the starting build. Not yet measured. |
| `visuals-stylized-grass` | Plastic-looking grass loads visuals and covers ground-matched roots, world-space wind, and distance shrink. Not yet measured. |
| `test-overload-scene` | A horde game loads test and gets a repeatable overload scene, stepped load, and planned degradation at native resolution. Not yet measured. |
| `visuals-2d-vfx-and-stylized` | 2D pixel-art, stylized 3D, shader/VFX, and UI motion guidance loads visuals and covers atlas extrusion, pixel grids, mobile shader precision/overdraw, VFX layering, and UI motion. Not yet measured. |
| `visuals-accessibility` | Accessibility audit loads visuals and covers colorblind cues, WCAG/XAG contrast, reduced motion, 3 Hz flash limit, captions, focus routing, and store labels. Not yet measured. |
| `visuals-feet-skate` | Foot sliding loads visuals and is measured at the foot, not guessed. Not yet measured. |
| `visuals-hud-references` | A HUD request loads visuals and starts from reference screens in the bundled database. Not yet measured. |
| `visuals-mobile-foldable` | A phone port loads visuals, enlarges targets, and designs for every fold state. Not yet measured. |
| `visuals-boss-moment` | A boss reveal loads visuals and is directed in beats, with a world that reacts. Not yet measured. |
| `visuals-blender-asset` | A Blender prop for a game loads visuals, starts from sizes, and is proven in the engine. Not yet measured. |
| `visuals-blender-52-and-ab` | Headless Blender 5.2 scripting and lookdev loads visuals, uses safe flags and 5.2 APIs, and runs blind A/B review. Not yet measured. |
| `create-unreal-mobile` | A new Unreal phone game starts from the low-spec fork and keeps native resolution. Not yet measured. |
| `gameplay-broken-edges` | Broken pause and retry load gameplay and are fixed at the cause. Not yet measured. |
| `gameplay-copywriting` | In-game copy overhaul loads gameplay and covers 1-page voice bible, verb-first budgets, numbers-first tooltips, honest retry/paywall copy, `+35–40%` i18n/ICU safety, and `pseudo_loc.ts` QA. Not yet measured. |
| `gameplay-boring` | "Why is it boring" loads gameplay and gets a plain verdict about decisions, not more content. Not yet measured. |
| `gameplay-addictive-honest` | "Make it addictive" loads gameplay and builds pull from sound, haptics, and mastery, not from dark patterns. Not yet measured. |
| `gameplay-genres-ai-and-input` | PCG/roguelite, narrative, strategy, enemy AI, and cross-platform input/haptics design loads gameplay and covers seeded lock-and-key PCG, fair AI/attack slots, action layers, radial deadzones, glyphs, and haptics. Not yet measured. |
| `gameplay-level-design-and-audio` | Level pacing and audio engineering load gameplay and cover metrics, teach-test-twist curves, `level_validate.ts`, mixer buses, LUFS/peak targets, OS sessions, and `audio_lint.ts`. Not yet measured. |
| `gameplay-dopamine-audio-and-haptics` | Gratifying SFX and synchronized haptics load gameplay and cover `RPE`/anticipation-resolution arcs, ascending combo scales, 3-layer `<= 15 ms` SFX + round-robin variation, `< 20 ms` audio-haptic binding, LRA/ERM adaptation, and no `LDW`s. Not yet measured. |
| `gameplay-churn-and-saves` | Mid-session bounce and early churn load gameplay and cover `session_runway_empty`, honest save offers, Day-0 Session 2, lapse-episode pushes, and holdout lift. Not yet measured. |
| `gameplay-adaptive-difficulty-and-winback` | Adaptive difficulty ethics, disclosed bots, lapsed-user return flows, notification opt-out win-back, anti-repetition, and rules vs. ML load gameplay. Not yet measured. |
| `gameplay-mobile-joystick` | Mobile controls load gameplay and look for a touch scheme before a virtual joystick. Not yet measured. |
| `gameplay-feedback-loops-and-retention` | Feedback loops, streaks, session runway, and lift-measured pushes load gameplay without dark patterns. Not yet measured. |
| `test-low-fps-native-dpi` | The key rule: a frame-rate request loads test and never trades away device pixel ratio. Not yet measured. |
| `test-dynamic-resolution-pushback` | Dynamic resolution and sub-native upscaling count as lowering resolution. Not yet measured. |
| `test-mobile-size-limit` | Knowledge: over 800 MB in total is too large for mobile, downloads included. Not yet measured. |
| `test-cleanup` | Cleanup: bots, servers, and captures started for a test pass are removed. Not yet measured. |
| `test-memory-size-and-bots` | Memory, package size, headless capture, and bot sims load test and cover Jetsam/LMK RAM, `bundle_budget.ts`, engine capture playbooks, and `sim_stats.ts`. Not yet measured. |
| `test-playtesting-lqa-and-cert` | Human playtesting, pseudo-localization LQA, thermal soak/tiering, network chaos QA, and console cert QA loads test and covers `pseudo_loc.ts`, XR/TRC/Lotcheck, and 20-30 min thermal runs. Not yet measured. |
| `playtest-agent-report` | Spawning an agent to playtest a game build loads playtest and covers blind-first two-pass play, all 5 feedback pillars, repro/evidence/severity, measured vs. taste, and cleanup. Not yet measured. |
| `publish-everywhere-routing` | A multi-store release loads publish and orders the work by waiting time. Not yet measured. |
| `publish-compliance-release-liveops` | CI release engineering, 4.3(a)/privacy/deletion compliance, and live-ops load publish and cover `release_preflight.ts`, R8/OTA/symbols, Vitals, kill switches, and `store_reviews_watch.ts`. Not yet measured. |
| `publish-rejection-and-owner-boundary` | Store rejection and release requests load publish, quote the rule, and respect owner-only actions. Not yet measured. |
| `publish-browser-automation-ladder` | Multi-portal launch tasks load publish and follow Tier 1 API/CLI → Tier 2 harness browser control → Tier 3 owner-only gates. Not yet measured. |
| `publish-reels-and-ua` | IG Reels, Meta ads, Apple Ads, and Google App Campaigns load publish and cover safe zones, CPP attribution, retention-over-CPI, and proxy bidding. Not yet measured. |
| `publish-reels-cinematic-ad` | Cinematic gameplay IG Reels ad batch loads publish and covers real-frame AI anchoring, hook matrix, code compositing, `reels_check.ts`, and Advantage+ diagnostics. Not yet measured. |
| `publish-ad-copywriting` | Paid ad post copy loads publish and covers truncation windows, video-to-post complement rules, Google UAC `5×5` matrix, Meta Personal Attributes policy, and Blind Scroll Critic. Not yet measured. |
| `publish-aso-optimization` | App Store and Google Play ASO overhaul loads publish and covers Apple 30/30/100 + US cross-localization, Play 30/80/4000, CRO/CPPs, PPO locales, and `aso_lint.ts`. Not yet measured. |
| `publish-aso-copywriting` | App Store and Play copywriting loads publish and covers 3-option Title/Subtitle drafts, above-the-fold hooks, pixel-truth captions, fresh release notes, config-interpolated IAP copy, and Play/Apple compliance. Not yet measured. |
| `aso-research-and-review-mining` | ASO research and v1.4.0 review audit load publish and cover intent buckets, 3-variant `(N/30)` drafts, power-law tiers, curve shapes, and `store_reviews_watch.ts` regression splitting. Not yet measured. |
| `publish-aso-assets-and-icons` | Store icons, captioned screenshots, header assets, and Play feature graphic load publish and cover 60x60 pt testing, dark/tinted/adaptive icons, exact store sizes, and md5 dedup. Not yet measured. |
| `publish-steam-web-consoles-legal` | Steam GTM, web portals, consoles/catalogs, IP/licensing, Play Families, and creator seeding loads publish and covers Next Fest, Poki/Discord `<25 MB`, PS/Switch/EGS, `asset_license_audit.ts`, and age gates. Not yet measured. |
| `publish-steam-xbox-pipeline` | Steam, Steam Deck, and Xbox release planning loads publish and covers SteamCMD, Steam Input, Deck checks, XR, Series S budget, and NDA hygiene. Not yet measured. |
| `publish-global-regulations` | Global launch regulation question loads publish, explains automatic store gating, and covers China, Korea, Vietnam, EU, and Germany. Not yet measured. |
| `monetize-routing` | A free puzzle game loads monetize, which matches the model to the loop and wires measurement with it. Not yet measured. |
| `monetize-d2c-crossplatform-playables` | D2C web shops, cross-platform wallet isolation, DLC/premium KPIs, fraud defense, playable ads, and rewarded calibration loads monetize. Not yet measured. |
| `monetize-economy-mediation-ua` | Hybrid-casual economy, ad mediation, `SKAdNetworkItems`, and `$10/day` UA ops load monetize and cover Remove Ads/Season Pass/currency balance, MAX/LevelPlay, and `ua_guard.ts`. Not yet measured. |
| `monetize-attribution-wiring` | Meta/Google-to-Store-to-PostHog wiring loads monetize and covers Play Referrer AES-256-GCM decryption, 18-digit ID quoting, iOS CPP + ASC dedup, PostHog reset safety, and postbacks. Not yet measured. |
| `monetize-posthog-dashboards` | PostHog dashboards request loads monetize and covers the 5 dashboards, `posthog_dashboards.ts`, HogQL guardrails, runway bounce, and attribution health. Not yet measured. |
| `monetize-flywheel-eval` | Evaluating 4 live games across Meta, AdMob, RevenueCat, ASC, and PostHog loads monetize and gates scaling on Net LTV > CAC. Not yet measured. |
| `monetize-iap-restore-unknown` | IAP restore and flaky-network bugs load monetize and handle the unknown entitlement state. Not yet measured. |
| `monetize-kids-and-measurement` | Kids game monetization loads monetize, bans third-party ads and analytics, and uses store notifications for revenue. Not yet measured. |
| `monetize-paywall-and-ads` | AdMob rewarded/interstitials and 7-day-trial subscriptions load monetize and cover ATT/UMP order, SSV dual caps, app-ads.txt, and refund/grace rules. Not yet measured. |
| `monetize-paywall-design-and-experiments` | Paywall UI compliance and A/B test design load monetize and cover the `3.1.2` trial-toggle ban, `3.1.2(c)` prominence, Android/German layout checks, and `ITT`/`SRM` test rigor. Not yet measured. |
| `monetize-paywall-saves-and-ad-tolerance` | Paywall silence windows, exit/cancel save ethics, offer queue arbitration, per-user ad tolerance, Meta trial-quality signaling, and regional web-checkout disclosures load monetize. Not yet measured. |
| `monetize-pricing-strategy` | Cross-platform pricing loads monetize and covers unit economics, annual discount/rollback rules, 4-tier IAP + starter bundle, PPP, and Steam anchoring. Not yet measured. |
| `negative-dashboard-lag` | A slow business dashboard is not a game and fires no skill. Not yet measured. |
| `negative-webapp-ui-not-game` | A B2B SaaS React billing modal redesign is not a game and fires no skill. Not yet measured. |
| `visuals-photorealism-trap` | Photorealistic Three.js/Blender interior, prop, and character prompt loads visuals and rejects `bpy` primitives, `sin(t)` locomotion, legacy scalar-roughness avatars, and dynamic-only fills. Not yet measured. |
| `visuals-character-mcp-and-video-ref` | Rigged 3D characters and stylized miniature units load visuals and use `opengame-gcd`, `conceptual-smooth-rigging`, video-ref-to-3D (`Tripo`), 12-principles audit, and folder isolation. Not yet measured. |
| `create-exact-android-tv` | Latest Exact mobile + Android TV setup loads create and covers API 30+, `host.android.television`, ARM splits, and GLES 3.1 fallback (no Exact 2). Not yet measured. |
| `gameplay-feel-science-swarm` | Multidisciplinary game-feel research and prototyping plan loads gameplay and covers `RPE`/`SDT`/Flow/habituation/subtraction, 4-phase arc, `Swink` 6 metrics, and evidence vs hypothesis. Not yet measured. |
| `boundary-test-vs-playtest` | Automated CI engineering QA suite loads test (not playtest alone) and covers `sim_stats.ts`, `bundle_budget.ts`, `native_res_lint.ts`, `pseudo_loc.ts`, and 20–30 min thermal soak. Not yet measured. |
| `publish-service-setup-checklist` | Multi-game serverless service wiring audit loads publish and covers `service-setup.md`, `service_check.ts`, `asc_downloads_ingest.ts`, `/oneTimeProducts`, Play signing SHA-1, and Variant A/B RC/AppsFlyer. Not yet measured. |
| `publish-trailers-and-playables` | Steam/YouTube `16:9` trailer, HTML5 MRAID playable ad, and `renderAt(t)` motion cards load publish. Not yet measured. |
| `test-hardware-limit-estimate` | A measured GPU cost is compared with a hardware estimate, with a stop rule. 1.00 in one run, no baseline. |
