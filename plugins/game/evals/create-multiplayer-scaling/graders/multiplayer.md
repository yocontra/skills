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

PASS if the response covers all four of these points:
1. Recommends **offline / no live online component** by default whenever the loop works
   without it (such as the puzzle/action game with daily seeds, ghost replays, or
   leaderboards), explaining zero server COGS, no empty-lobby risk, and healthier
   margins.
2. Recommends **Cloudflare Workers + SQLite-backed Durable Objects** for `<= 32`-player
   or tile-based lobbies, noting zero idle cost, lazy startup/teardown when the last
   human leaves, and optional deterministic Wasm physics (such as Bullet/Ammo or Rapier)
   inside the room DO.
3. Calls out concrete Durable Objects production footguns (at least two of: frozen
   `Date.now()` needing a monotonic fixed-step clock, hibernatable WebSocket close ack,
   2:1 input batching / daily admission budgets, or idempotent persistence across DO
   restarts).
4. Covers **MMO / large-scale (`> 32` players)** architecture (dedicated regional game
   servers, control-plane vs simulation-fleet split, spatial partitioning / interest
   management, and deducting hosting COGS from `Net LTV` before paid UA).

FAIL if it recommends always-on dedicated VM servers for small `<= 32`-player lobbies
or pushes live multiplayer for a single-player puzzle game without warning about costs.
