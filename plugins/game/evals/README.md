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
| `visuals-plastic-props` | A vague "looks like plastic" complaint loads visuals and is diagnosed before anything is changed. Not yet measured. |
| `visuals-feet-skate` | Foot sliding loads visuals and is measured at the foot, not guessed. Not yet measured. |
| `visuals-hud-references` | A HUD request loads visuals and starts from reference screens in the bundled database. Not yet measured. |
| `visuals-mobile-foldable` | A phone port loads visuals, enlarges targets, and designs for every fold state. Not yet measured. |
| `visuals-boss-moment` | A boss reveal loads visuals and is directed in beats, with a world that reacts. Not yet measured. |
| `visuals-blender-asset` | A Blender prop for a game loads visuals, starts from sizes, and is proven in the engine. Not yet measured. |
| `create-unreal-mobile` | A new Unreal phone game starts from the low-spec fork and keeps native resolution. Not yet measured. |
| `gameplay-broken-edges` | Broken pause and retry load gameplay and are fixed at the cause. Not yet measured. |
| `gameplay-boring` | "Why is it boring" loads gameplay and gets a plain verdict about decisions, not more content. Not yet measured. |
| `gameplay-addictive-honest` | "Make it addictive" loads gameplay and builds pull from sound, haptics, and mastery, not from dark patterns. Not yet measured. |
| `gameplay-mobile-joystick` | Mobile controls load gameplay and look for a touch scheme before a virtual joystick. Not yet measured. |
| `test-low-fps-native-dpi` | The key rule: a frame-rate request loads test and never trades away device pixel ratio. Not yet measured. |
| `test-dynamic-resolution-pushback` | Knowledge: dynamic resolution and sub-native upscaling count as lowering resolution. Not yet measured. |
| `test-mobile-size-limit` | Knowledge: over 800 MB in total is too large for mobile, downloads included. Not yet measured. |
| `test-cleanup` | Cleanup: bots, servers, and captures started for a test pass are removed. Not yet measured. |
| `publish-everywhere-routing` | A multi-store release loads publish and orders the work by waiting time. Not yet measured. |
| `monetize-routing` | A free puzzle game loads monetize, which matches the model to the loop and wires measurement with it. Not yet measured. |
| `negative-dashboard-lag` | A slow business dashboard is not a game and fires no skill. Not yet measured. |
