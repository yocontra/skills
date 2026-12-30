# Level design, pacing, and automated validation

Design levels from the player's physical metrics and sightlines outward, prove pacing in
plain shapes before art locks geometry, and run automated checks so no unsolvable or
broken stage reaches a build.

For micro feel, combat tells, and camera rules, see [systems](systems.md). For core loops
and retention arcs, see [engagement and loops](engagement-and-loops.md).

## 1. Anchor player metrics before blocking out levels

A small metrics table referenced across level builders or editor grids keeps scale
consistent:

- Movement speed, acceleration, turn radius, and hitbox size.
- Maximum comfortable jump/dash distance and height (plus coyote-time margin).
- Minimum hallway/lane width for smooth steering without snagging on corners.
- Sightline distance: how far ahead a player can read the next hazard or objective at
  normal camera height and aspect ratio (check both portrait and landscape if shipped).
- Touch margin: keep interactive targets clear of screen edges, notches, and thumbs.

## 2. Teach -> test -> twist -> combine

Every compact game (`15–30` stages or structured wave chapters) stays fresh by layering
one mechanic at a time:

1. **Teach (safe):** introduce the mechanic where failure is cheap or impossible and the
   goal reads visually without a text box.
2. **Test (clean):** ask for one clear execution with modest risk.
3. **Twist (surprise):** change one constraint (timing, moving hazard, resource trade-off,
   or tighter space).
4. **Combine (mastery):** pair the mechanic with a previous one to reward real choice.

Alternate intensity with brief rest beats (upgrade, safe room, reveal, shorter breezy
stage) so players feel momentum instead of fatigue. Use **indirect control** (constraints,
clear goals, visual cues, sightlines, moving actors, and audio/music cues) instead of
invisible walls or nagging popups so players feel autonomous while reading the intended
path. Avoid flat empty arenas, blind drops, and stages with a single dominant solution.

- **Hidden shortcuts and teased-early tools:** leave subtle visual clues for skill-based
  shortcuts worth sharing (avoid hiding them so deeply nobody finds them), and tease
  unreachable areas early before granting a movement tool that stays fun everywhere
  (not a single-door key).
- **Uninterrupted walkthroughs and geometry-derived maps:** test full on-foot traversal
  across stairs, doorways, and bridges (teleport tests miss snags), and generate
  in-world maps or clearance grids directly from real level geometry so navigation never
  drifts.

## 3. Data-driven schemas and asset fingerprinting

Keep level definitions in structured data (`JSON`, `YAML`, or engine data assets) rather
than hardcoding coordinates across scripts:

- Record `id`, dimensions or graph topology (`grid` or `nodes`/`edges`), `spawn`, `goal`,
  `difficulty` target, objective counts, and referenced `assets`.
- Hash each level's definition together with its referenced models/textures/data so any
  later edit automatically flags stale QA sign-offs and screenshot captures.

## 4. Reference four-stage `level:check` pipeline

Adapt the stages that fit your game type:

1. **Schema & registry freshness:** validate types, bounds, unique IDs, and missing asset
   references.
2. **Headless invariants & solvability:** verify reachability from spawn to goal, check
   difficulty progression curves, and run automated bots to confirm clear rates and score
   difficulty (`0–10`).
3. **Camera & occlusion check:** confirm spawn, objective, and first hazard are visible
   without walls or UI blocking them across supported aspect ratios.
4. **Multi-viewport × multi-locale captures:** render key states across phone/tablet/
   desktop widths and long/RTL locales to catch clipped signs or dead zones.

As an optional helper, you can run the deterministic validator against any grid or graph
level pack:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/level_validate.ts levels.json --json
```

It validates required fields, checks BFS reachability from `spawn` to `goal`, flags
unexpected difficulty spikes or drops, and emits per-level SHA-256 fingerprints. For
endless or deal-based generators, also enforce dynamic hand solvability and fair `DDA`
boundaries in [adaptive difficulty and fair play](adaptive-difficulty-and-reengagement.md).
