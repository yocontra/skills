# Multiplayer architecture: offline-first, Durable Objects, and MMO scaling

Online infrastructure is the fastest way for an indie game or small studio to burn cash
before proving unit economics. Choose the simplest tier that genuinely serves the core
loop.

For general simulation boundaries and cloud-save conflict resolution, see
[architecture, lifecycle, and saves](architecture.md). For how hosting costs affect unit
economics, see [portfolio flywheel](flywheel.md) and
[unit economics eval](../../monetize/references/unit-economics-eval.md).

## Contents

- [Start offline-first when possible](#start-offline-first-when-possible)
- [Pick the cheapest tier that fits](#pick-the-cheapest-tier-that-fits)
- [Tier 2: Cloudflare Workers + Durable Objects (`<= 32` players or tile lobbies)](#tier-2-cloudflare-workers-durable-objects-32-players-or-tile-lobbies)
- [Tier 3: Large-scale and MMO (`> 32` concurrent players)](#tier-3-large-scale-and-mmo-32-concurrent-players)
- [Netcode mechanics and transport trade-offs](#netcode-mechanics-and-transport-trade-offs)
- [Anti-cheat threat model (right-sized)](#anti-cheat-threat-model-right-sized)
- [Store and safety considerations for online games](#store-and-safety-considerations-for-online-games)

## Start offline-first when possible

Prefer **no live online component** unless real-time interaction between humans is the
core reason the game is fun.

- **Zero server COGS.** Hosting costs lower `Net LTV` and raise the `CAC` ceiling you
  need to clear to scale paid ads.
- **No empty-lobby death spiral.** Low-DAU multiplayer games feel broken on day one;
  single-player games feel full with one player.
- **Simpler compliance and resume.** No real-time chat/voice moderation, no lag spikes on
  commutes, and instant background/resume on phones.
- **Async social without live servers.** Get competition and retention cheaply with
  deterministic daily seeds, ghost replays, leaderboards, and compact cloud saves
  (`architecture.md`).

## Pick the cheapest tier that fits

| Tier | Best for | Stack | Idle cost |
|---|---|---|---|
| **Tier 0: Offline** | Single-player, puzzle, arcade, roguelite, narrative | Local sim + optional cloud save / leaderboards | `$0` |
| **Tier 1: Async / turn-based** | Word games, turn-based strategy, asynchronous raids, leaderboards | Stateless Workers/serverless HTTP + D1/Postgres, idempotent move IDs, optimistic previews | `$0` |
| **Tier 2: Small live lobbies (`<= 32` players) or tile-based worlds** | Co-op, arena duels, party games, social towns, tiled hubs | **Cloudflare Workers + SQLite Durable Objects** (optional Wasm physics) | `$0` |
| **Tier 3: Large-scale / MMO (`> 32` concurrent players in one shared sim)** | Open-world MMO games, large battle royales, persistent single-shard worlds | Regional dedicated servers (Agones, Hathora, Edgegap, PlayFab) + control plane | Always-on warm pool |

## Tier 2: Cloudflare Workers + Durable Objects (`<= 32` players or tile lobbies)

For real-time games that fit inside **`<= 32` concurrent players per lobby** — or larger
worlds partitioned into **tile/zone-based lobbies** of `<= 32` players each — a strong
low-cost default is one SQLite-backed Cloudflare Durable Object per room or tile. A
stateless Worker handles authentication, rate limiting, and daily admission checks, then
upgrades WebSockets into the room's Durable Object (`new_sqlite_classes` in
`wrangler.jsonc`).

This gives you automatic global per-room routing, zero idle VM bills when rooms empty,
and low variable cost per active player so `Net LTV > CAC` stays realistic. Any engine
that speaks WebSockets (web, Unity, Godot, Unreal, Bevy, native mobile) can talk to the
same room protocol.

### Tile-based world lobbies

Partition larger towns, hubs, dungeons, or grid worlds into discrete tiles capped at
`<= 32` players, each mapped to its own Durable Object. When a player crosses a tile
boundary, issue a short-lived single-use transfer seat token for the destination tile
and hand off the WebSocket connection cleanly.

### Authoritative physics inside Durable Objects

When movement, projectiles, or collisions need server authority against cheating, run
deterministic Wasm physics (for example, Bullet/Ammo Wasm via
[`colyseus-cloudflare`](https://github.com/yocontra/colyseus-cloudflare), or Rapier
Wasm) inside the room Durable Object:

- Step the authoritative world at `20 Hz` (for example, `3` sub-steps of `1/60 s` per
  tick) and broadcast state patches to connected clients.
- Predict smooth `60 fps` movement locally using the same physics step and collision
  shapes, then reconcile against incoming authoritative snapshots.

### Production Durable Objects pitfalls

1. **Frozen `Date.now()` across quiet timer callbacks.** Cloudflare Workers freezes
   `Date.now()` between I/O events. Stock room clocks stall during quiet intervals, and
   tab-stall packet bursts can trip naive per-second rate limiters. Use a monotonic
   fixed-step clock (`Math.max(Date.now(), currentTime + stepMs)`) and a per-socket
   token bucket (for example, `20` sustained frames/s, `60`-frame burst budget).
2. **Zero idle burn (lazy startup and teardown).** Store expiring single-use seat
   tokens in DO SQLite without spinning up physics. Initialize Wasm once per isolate,
   build the physics world only on the first verified WebSocket join, and stop timers
   plus destroy the world when the **last human leaves** (avoid letting bots keep a room
   awake).
3. **Hibernating WebSocket close ack.** Call
   `socket.close(code === 1005 || code === 1006 ? 1000 : code, reason)` inside
   `webSocketClose`. Without acknowledging the close frame, browsers stall waiting for
   a close timeout before reconnecting.
4. **2:1 input batching and daily admission budgets.** Cloudflare meters inbound
   WebSocket messages at a `20:1` request discount. Batching `2` reliable input frames
   per socket message (flushing a lone packet after `~100 ms` and sending control packets
   immediately) halves billed requests. Consider enforcing a shared daily budget
   (room-seconds, WebSocket frames, max concurrent rooms) in a directory DO so traffic
   spikes cannot create surprise bills; fall back cleanly to solo or practice mode when
   capped.
5. **Transient memory and idempotent settlement.** A Durable Object restart clears
   in-memory physics state. Persist currency, XP, and inventory settlements to DO SQLite
   first under idempotent keys, flush batched writes to D1/Postgres periodically with
   alarm-based retry, and close stale sockets with code `1012` so clients reconnect with
   a fresh seat token.
6. **Edge rate limiting before Durable Objects and databases.** Put Workers rate-limiting
   bindings in front of guest and auth routes so abuse does not hit D1 or wake Durable
   Objects.

## Tier 3: Large-scale and MMO (`> 32` concurrent players)

Move past Durable Objects only when your core design genuinely requires more than `32`
players interacting inside one shared, continuous simulation.

- **Split control plane from simulation fleet.** Keep auth, accounts, inventory,
  trading, matchmaking, guilds, and chat on stateless serverless services + a
  transactional database. Run real-time physics and combat on regional dedicated game
  servers (Agones on Kubernetes, Hathora, Edgegap, or PlayFab Multiplayer Servers).
- **Spatial partitioning and interest management.** Split worlds into zones, shards, or
  area-of-interest cells with replication graphs so each client only receives nearby
  relevant entities. Cap per-player bandwidth (`<= 10–30 KB/s`).
- **Fixed ticks and async persistence.** Run server-authoritative ticks (`10–30 Hz` for
  world/MMO, `30–60 Hz` for fast action) with client prediction, reconciliation, and
  snapshot interpolation. Avoid blocking a simulation tick on database I/O; flush
  economy writes through async idempotent ledgers.
- **Bin-pack shards.** Keep minimal warm pools per region and pack players onto active
  instances before booting new nodes to avoid paying for half-empty servers.
- **Budget COGS into `Net LTV` before paid UA.** Estimate server compute, egress,
  database, and voice cost per active player-hour and subtract it from `Net LTV` before
  running paid acquisition. Prove the core loop offline or in small `<= 32`-player
  lobbies first whenever possible.

## Netcode mechanics and transport trade-offs

When building real-time multiplayer (either on Durable Objects or dedicated servers),
these techniques keep play smooth across real mobile and home networks:

- **Client-side prediction and reconciliation.** Keep a sequence-numbered input ring
  buffer on the client so movement responds instantly on press. When an authoritative
  snapshot arrives, replay unacknowledged inputs from that tick onward and smooth only
  the **visual render transform** (decoupled from simulation state) to avoid abrupt
  snapping or rubber-banding.
- **Interpolation and lag compensation.** Render remote players slightly in the past
  (`~100–150 ms` interpolation buffer) so motion stays smooth across jitter. For hitscan
  or fast projectiles, rewind server hitboxes briefly using a bounded window (for
  example, `<= 150–250 ms`) so high-ping attackers cannot shoot someone far around a
  corner.
- **Server-spacing timestamp mapping and bounded extrapolation.** Map the first server
  snapshot timestamp onto the local clock once and reuse that offset (recomputing offset
  per packet re-introduces burst arrival jitter; reset on reconnect). Interpolate along
  shortest rotation arcs, ease gap extrapolation toward a hard cap from the **last
  accepted authoritative pose** (never from the last drawn pose, which compounds drift),
  and snap across teleports while excluding the jump from animation speed.
- **Rollback determinism traps.** Avoid non-deterministic `Math.sin`/`cos`/floating-point
  order drift across CPU architectures (or use fixed-point math for lockstep/rollback).
  Suppress duplicate VFX/audio hits during re-simulation ticks so explosions do not
  replay twice.
- **Transport choice.** WebSockets run over TCP and can suffer **head-of-line blocking**
  under mobile packet loss (fine for cozy/turn-based/slow-tick games; painful for fast
  shooters). Prefer unreliable UDP / WebRTC DataChannels for frequent position deltas
  and reserve reliable channels for discrete events. Bit-pack or delta-compress state
  snapshots to keep per-player bandwidth low.

## Anti-cheat threat model (right-sized)

Match protection effort to what is actually at risk:

- **Offline single-player:** skip heavy DRM/anti-cheat — it hurts accessibility,
  modding, and Steam Deck/Proton with zero revenue gain.
- **Async leaderboards / F2P economies:** validate scores via deterministic replays or
  plausibility bounds, and keep currency/purchases server-authoritative with idempotent
  transactions.
- **Competitive PvP:** never trust client damage, cooldowns, positions, or currency.
  Check movement speed, clock skew, and teleport plausibility server-side; on PC, verify
  any kernel/user-mode anti-cheat supports **Steam Deck / Proton** before choosing it.

## Store and safety considerations for online games

For games with live multiplayer or player-to-player interaction, plan for:

- In-game **report**, **block**, and **mute** controls, with server-enforced blocklists
  across chat, voice, and custom player names.
- An in-app **account deletion** path (required by Apple and Google Play when accounts
  exist).
- Clean **reconnecting** phase states and reward safety on mobile network drops.
- A graceful **offline or practice fallback** if matchmaking is empty or hosting caps
  are hit.
