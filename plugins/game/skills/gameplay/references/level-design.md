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

## 2. Teach, test, twist, combine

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

## 3. Spatial craft: 20 level-design patterns

| Pattern | Build it | Common mistake |
|---|---|---|
| **Distant landmark** | Frame a tall goal between opening terrain, hide it briefly along the trail, and reveal it again at a fork | Making every rooftop the same height so the landmark disappears into the skyline |
| **Locked shortcut** | Show the barred gate beside a hub or camp early, wrap the long route back to its far side, and let players see the hub through the bars before unlocking | Dropping players back into a familiar room from an angle they do not recognize |
| **Light as a guide** | Inspect the doorway at gameplay camera height, place the brightest pool on the next interactive action (ladder, handle), and verify contrast with markers turned off | Lighting a decorative door brighter than the real exit |
| **Safe first try** | Put a shallow floor and quick return ramp under a new move's first attempt, then reuse the exact same distance and timing over real danger | Changing the jump distance and adding a moving target on the first real attempt |
| **The reveal** | Keep the approach tunnel low and narrow with one final bend hiding the horizon, opening onto a safe overlook before descent | Triggering a fight the instant players reach the overlook |
| **Sightline teasers** | Show a reward behind glass or a fence with a nearby clue (vent, loose cable) to the entrance, and confirm progress visually from inside | Showing a prize that stays locked until a much later chapter with no clue |
| **Breadcrumb trails** | Record a real jump and place pickups along the exact takeoff, arc (dipping under low ceilings to teach early release), and safe landing | Placing pickups on a pretty curve the character physics cannot follow |
| **The return trip** | Teach the original layout on entry, change one clear spatial rule (flooding a canal so overhead balconies become stepping stones), and reuse those familiar details on exit | Making players walk the same empty corridor twice with nothing new to do |
| **Combat cover** | Place solid refuge near arena entry, time sprint crossings against enemy reload windows, and offer an exposed flank route for a side shot | Putting every cover piece in one straight line so there is no reason to flank |
| **The quiet room** | Signal safety consistently (familiar door latch sound), give hands a small job (reload bench or map), and let audio preview the next threat before exiting | Spawning an ambush inside a room signaled as safe |
| **One-way drops** | Let the camera tilt down to inspect the landing, signal height visually (broken ladder), and keep essential items accessible or reachable later | Putting a permanent drop just beyond a blind corner |
| **Color coding** | Reserve one color for one system (blue for water pipes), pair it with a shape or symbol for colorblind readability, and repeat at junctions | Reusing that functional color on decorative props that lead nowhere |
| **Optional loop** | Keep the main road visible beside a short split, put a payoff at the far end, and reconnect ahead near a recognizable sign | Making the side route so long that players forget where they were headed |
| **Sound landmarks** | Anchor a distinct spatial sound (waterfall, machinery) to a hidden target and walk every branch to confirm volume increases along the right route | Playing the audio cue at the same volume everywhere in the area |
| **The high route** | Keep the ground path viable with cover, expose the climb briefly to patrols, and reward elevation with sightline information and a second entrance | Giving rooftops perfect cover and every advantage for free |
| **The funnel** | Route multiple entrances through one shared threshold when every player needs to see a key event, then reopen flank paths right after | Holding players in a narrow hallway long after the event ends |
| **Environmental clues** | Decide the exact backstory event and work backward (outward-bent bars, footprints, claw marks leading to an open vent) | Scattering identical debris everywhere until the trail disappears |
| **The moving window** | Let players watch a full hazard cycle from a safe ledge, add a pre-cue (valve click), and time the crossing for normal sprint plus reaction delay | Hiding a second hazard vent until the player is already committed |
| **The hidden room** | Establish an architectural rhythm (repeated arches or torches), break it once with a subtle cue (tilted torch, floor scrape marks), and confirm interaction (falling dust) | Making a secret depend on pressing every blank wall with no visual clue |
| **The final test** | Recall two mastered moves separately, frame the full route from the starting ledge, and require chaining them together (for example, dash into wall jump) | Introducing a brand-new control midway through the climax jump |

## 4. Data-driven schemas and asset fingerprinting

Keep level definitions in structured data (`JSON`, `YAML`, or engine data assets) rather
than hardcoding coordinates across scripts:

- Record `id`, dimensions or graph topology (`grid` or `nodes`/`edges`), `spawn`, `goal`,
  `difficulty` target, objective counts, and referenced `assets`.
- Hash each level's definition together with its referenced models/textures/data so any
  later edit automatically flags stale QA sign-offs and screenshot captures.

## 5. Reference four-stage `level:check` pipeline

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
boundaries in [fair play and DDA](fair-play-and-dda.md).
