# Genre design patterns, procedural generation, and game AI

Action-platformer feel is only one corner of game design. Use these genre checklists
and AI patterns when building narrative, puzzle, roguelite, strategy, sim, or RPG games —
adapt what fits and skip what does not.

For core loop critique, feel, and touch ergonomics, see [gameplay](../SKILL.md). For
level metrics and validation, see [level design](level-design.md).

## 1. Genre patterns beyond real-time action

### Narrative and dialogue
- **Foldback and hub-and-spoke structure.** True exponential branching multiplies writing,
  VO, and QA costs fast. Rejoin branches at shared plot beats while keeping local state
  flags (who trusts you, what item you carried) so choices still feel remembered.
- **Bark budgets and pacing.** Keep repeating combat/idle barks short, rare, and cooled
  down per topic so lines do not irritate on hour five. Match subtitle display timing to
  locale reading speed and keep speaker tags clear.
- **I18n-safe dialogue.** Avoid concatenating dynamic fragments (`"You gave " + item + " to " + npc`);
  use full ICU/template messages with grammatical gender/number context where needed.

### Procedural generation (PCG) and roguelites
- **Versioned seeded determinism.** Pass an explicit seed and generator version so bug
  reports and daily runs reproduce identically — and bump the version intentionally when
  changing rules.
- **Constraint and lock-and-key graphs.** Generate macro structure (start, progression
  gates, keys/abilities, boss, reward loops) before decorating rooms so generated runs
  remain solvable without dead ends.
- **Beat "10,000 bowls of oatmeal."** Pure random layouts blur together. Combine
  hand-authored room chunks or encounter templates with controlled macro pacing
  (intensity curve, biome landmarks, distinct risk/reward forks).
- **Automated seed sweeps.** Run headless solvability and distribution checks across
  hundreds or thousands of seeds to catch unreachable goals, missing loot, or boring
  all-empty streaks before human playtesting.

### Puzzle
- **"Aha" layering and zero moon logic.** Teach every rule visually in a safe isolated
  stage, then ask players to combine two known rules in an unexpected way. Avoid obscure
  solutions players can only find by brute-forcing every interaction.
- **Escalating hint ladders.** Offer progressive nudges (`direction` -> `relevant piece`
  -> `exact next step`) so stuck players recover satisfaction instead of closing the app.

### Strategy, sim, and RPG
- **Clear previews and safe undo.** Before committing a turn or placement, preview range,
  cost, hit chance/damage band, and affected tiles. Allow undo on reversible placement or
  selection steps before hidden information is revealed.
- **Additive vs multiplicative scaling.** Keep power math explicit: multiplicative
  modifiers compound explosively (fun for broken roguelite peaks, fatal for tight
  tactical balance). Model late-game numbers early on a single sheet.
- **Bottleneck visibility.** In management, factory, or tycoon sims, surface idle
  workers, jammed queues, and deficit rates visually inside the world so players diagnose
  problems without digging through three spreadsheets.

## 2. Enemy and NPC AI craft

Pick the simplest architecture that reads as smart and fun:

| Pattern | Best for | Strength |
|---|---|---|
| **Finite State Machine (FSM)** | Simple enemies, doors, bosses with clear phases | Tiny, predictable, easy to debug and telegraph |
| **Behavior Tree (BT)** | Guards, companions, multi-ability enemies | Reusable sub-behaviors and clean priority interrupts |
| **Utility AI** | Sims, RTS, adaptive squad members | Scores competing needs smoothly without brittle transitions |
| **Influence / heat maps** | Stealth, tactics, cover selection, RTS | Spatial reasoning for flanks, danger zones, and territory |

- **Fair perception, not omniscience.** Model vision cones, hearing radii, alert buildup,
  and last-known-position memory. Players feel clever when they can break line of sight,
  flank, or lure an enemy rather than fighting psychic bots.
- **Navigation and stuck recovery.** Pair pathfinding (NavMesh / A* / flow fields) with
  local steering/avoidance, doorway clearances matched to actor radius, and a gentle
  stuck detector that re-paths or respawns safely when geometry jams an actor.
- **Attack-slot managers.** In group combat, limit how many enemies wind up an attack at
  the exact same moment (while others circle, taunt, or reposition) so fights stay intense
  and readable instead of unfair swarms.
- **Readable intent barks and posture.** Telegraph state shifts (`curious`, `alert`,
  `charging`, `staggered`) through silhouette pose, color/emissive cues, and short
  audio barks before executing big moves.
- **Dynamic pacing directors.** Track player stress/tempo lightly to space out peaks and
  rest beats — avoid rubber-banding that transparently cheats away player mastery. For
  ethical `DDA` allowlists, dynamic solvability guards, and disclosed-bot transparency
  (excluding bots from meta balance stats), see
  [adaptive difficulty and fair play](adaptive-difficulty-and-reengagement.md).
