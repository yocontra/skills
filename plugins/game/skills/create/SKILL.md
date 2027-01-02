---
name: create
description: Make a cross-platform game from idea to launch, or run a 4-games-a-month portfolio flywheel — concept, engine choice, prototype, i18n, test, release, growth. Use for "make me a game", "game flywheel", "4 games a month", "set up i18n", "what is left before we ship?". Single job → matching skill.
argument-hint: "[idea, or path to the game]"
effort: high
---

$ARGUMENTS

# Make a game, start to finish

Prove the riskiest thing first, keep the game playable every day, and let the stores
shape the plan from the start instead of surprising you at the end.

For an existing game, play it, place it on the path below, and work on the first stage that
is not yet true. For a new one, make the creative calls yourself unless they were given.

[The bar](../../shared/bar.md) holds the fixed quality outcomes (and platform, store, and
legal limits are external constraints). Everything else here is guidance and starting
defaults — adapt approaches, stacks, budgets, and scripts to the game and use stronger
methods when available. Read [the bar](../../shared/bar.md) before you build.

| Stage | It is done when | Skill |
|---|---|---|
| Idea | One sentence says what the player does and why it is fun; one says who will buy it and where they will see it | `/game:gameplay`, `/game:monetize` |
| Prototype | Plain shapes, and someone wants another go | `/game:gameplay` |
| Slice | A few minutes at final quality, running on the weakest target device, with core monetization and analytics wired | `/game:visuals`, `/game:monetize`, `/game:test` |
| Production | Content fills the proven loop; every build runs on every platform | all |
| Test | Strangers finish the first session with no help; frame rate and native resolution hold | `/game:test`, `/game:playtest` |
| Release | Every store has approved a build that you installed from that store | `/game:publish` |
| Growth | You know where players leave and what they pay for, and each update answers it | `/game:monetize`, `/game:publish` |

If the prototype is not fun, change it or drop it. Art, content, and marketing will not
fix it.

## Decide early, because it is costly to change

- **Platforms and input.** Pick the launch platforms now. TV needs a remote or controller
  and text that reads from a sofa; phones need one thumb and short sessions; PC and
  console need full controller support. Design for the hardest input you will ship.
- **Output mode.** Decide up front whether the work is real-time (for example, 60 fps on
  target hardware) or an offline render (a trailer or key art). The two use different
  pipelines and budgets.
- **Web-first fun gate.** When proving fun on Web before shipping mobile or native
  builds, keep day-one foundations that are expensive to retrofit (`i18n` key extraction,
  responsive `9:16` and `16:9` HUD layouts, and `< 800 MB` asset budgets) while
  deferring native packaging, store listings, and billing or ad SDK machinery until Web
  gameplay is proven fun.
- **Engine.** First check which engines, SDKs, and reusable studio chassis are actually
  installed locally before recommending a stack you cannot build or run. Choose by
  target platforms, the look, and what the team knows. Check that
  each store you want has a real export path, consoles above all. For an existing game,
  keep its engine. For Unreal, consider [the low-spec fork](references/unreal.md) as a
  strong default when you want agent-driven playtests and budget phone targets (stock
  Unreal works fine when console certs or binary plugins require it). For mobile and TV games on Exact, use the Android
  [OpenGL ES 3.1 and TV guide](references/exact.md) so older phones and TVs work. Start
  with a minimal proven stack from
  [tools](../../shared/tools.md) (for example, a renderer, real physics such as Rapier,
  an editor MCP bridge, and Playwright for web) rather than hand-rolling physics or
  installing a sprawling toolchain.
- **Factual assets.** Keep real logos, copy, brand hex colors, and measured dimensions
  separate from creative choices. Read facts from reference files and list missing ones
  rather than inventing stand-in brand assets.
- **Architecture and patterns.** Keep rules, economy, pricing, caps, and paywall gates
  apart from rendering, input, storage, purchases, and platform services, so each port is
  a thin layer. Pure deterministic modules with a seed give you replays, bots, balance
  runs, and fast unit tests (or formal checks with `/lemmascript:convert-project`). See
  [architecture, lifecycle, and saves](references/architecture.md). Verify the chosen
  engine ships your genre's baseline tools (UI, saves, inventory, cameras) before
  committing, and timebox solo rewrites so perfectionism does not stall shipping.
- **Explicit phases.** Model any feature or UI lifecycle that would need three or more
  related boolean flags (paywalls, ad flows, loading, cutscenes) as a phase state machine
  with pure transition tests, to avoid stuck screens and soft locks.
- **Safe dev builds.** Guard physical-device dev builds so they never silently fall back
  to production APIs or live ad units without explicit intent.
- **Multiplayer.** Default to offline / no online component whenever the game works
  without it, to keep server costs at zero and margins healthy. For live rooms up to
  `32` players or tile-based lobbies, use Cloudflare Workers + SQLite Durable Objects;
  for MMO games, budget dedicated regional servers before committing. See
  [multiplayer](references/multiplayer.md).
- **Saves.** Give the format a version from the first build, migrate old ones, and decide what
  happens when two devices disagree.
- **Internationalization (`i18n`).** Wrap UI copy early and keep a typed locale profile
  (RTL, connected scripts, Western digits, per-script fonts, split catalogs, and CI
  ratchet) so the game and both store listings localize cleanly; see
  [game and store i18n](references/i18n.md).
- **Controls and screens.** On phones, choose a scheme made for touch before you accept a
  joystick, plan large targets, and design for every iPhone Duo hinge state from the start.
  For cross-platform action layers, deadzones, glyphs, and platform haptics, see
  [input and haptics](references/input-and-haptics.md).
- **Licensing and IP.** Track font embedding, music broadcast rights, open-source
  licenses, AI disclosures, and contractor IP assignment early — see
  [legal and IP](../publish/references/legal-and-ip.md).
- **Size.** A mobile game stays under 800 MB in total. That decides early how much is made by
  code and how much is shipped as files.
- **Budgets.** Frame rate, memory, and download size on the weakest device.
- **Money.** Premium, free with ads, purchases, or a subscription. It shapes the loop, so
  it cannot be added at the end.
- **Accounts and names.** Developer accounts, name and trademark checks, and console
  enrollment take weeks of waiting. Start them during the prototype and track live
  read-back proof with the [service map and checklist](../publish/references/service-setup.md).

Set up builds, crash reports, and a few analytics events with the slice, not at launch.
Put the store page up as soon as the game looks like itself, because an audience takes
longer to build than a game.

For a multi-game studio cadence (shipping compact AAA titles monthly, testing on IG
Reels, killing losers, and doubling down once `Net LTV > CAC`), see
[portfolio flywheel](references/flywheel.md).

## Larger indie games (multi-week or multi-month)

When a title spans more than a one-week flywheel sprint, add three lightweight production
guards (adapted from Richard `Lemarchand`'s *A Playful Production Process*):

- **Concentric rings.** Build outward in shippable layers: **Core ring** (the loop and
  controls polished to fun), **Inner ring** (primary mechanics and levels), **Outer
  ring** (secondary features). Cutting outer rings under schedule pressure still leaves a
  complete, playable game.
- **One-page Game Design Macro.** Replace a sprawling design doc with a single table
  mapping levels or beats × mechanics introduced × player goals × pacing. Treat it as a
  scope ceiling: adding a new cell means cutting or swapping an existing one. Rank
  features against the one-sentence core loop and park the bottom half for later —
  never keep a feature only because an agent already wrote the code. For system-level
  one-pagers (rule ownership, progression timelines, state-changing loops, routing,
  resource chains, and interaction matrices), see
  [one-page system design](references/one-page-design.md).
- **Separate `Feature Lock` from `Content Lock`.** Stop adding new mechanics at Feature
  Lock before scaling levels and art, and stop adding new content at Content Lock so
  bug triage and polish finish on a calm curve instead of crunch.

### Multi-agent production

- **Builder vs. Creative Director split.** Pair the building agent with a separate
  director/reviewer on a steady check-in cadence (for example, `~8–10 min` as a starting
  point) to break low-bar prototype anchoring and pull the builder out of tiny detail
  loops.
- **Disjoint specialists + one engine integrator.** Give asset specialists separate
  folders and CPU preview renders (avoiding GPU/build contention), keep one sole
  integrator owning engine assembly and playtests, and explicitly relay asset-contract
  updates to active specialists.
- **Git-tracked design checkpoints.** Commit a versioned `design/gdd.md` (plus refreshed
  live captures in `docs/screenshots/`) on the default branch whenever mechanics or art
  direction pivot mid-run, and instruct active workers to re-read it so long-running
  swarms do not drift on stale briefs.
- **Shared notes for agents with no shared memory.** Keep a request inbox for each system
  (who asks, what, and the frame that proves it), a taste file with the owner's exact words
  and settled decisions, and a log of rejected ideas so that nobody repeats them.
- **Guard against feature creep.** Many parallel builders add too many systems. Give shared
  concerns such as difficulty one owner, put unproven features behind a switch, and review
  the combined game, because systems that pass alone can fail together.

## Hand over

Report the stage the game is at, what you built, the calls you made, what is measured and
what is only believed, and the next thing that would most improve its chances.
