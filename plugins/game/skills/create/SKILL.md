---
name: create
description: Make a cross-platform game from idea to launch, or work out what an existing one still needs — concept, engine choice, prototype, production, test, release, growth. Use for "make me a game", "take this game to launch", or "what is left before we ship?". A single known job goes straight to the matching game skill.
argument-hint: "[idea, or path to the game]"
effort: high
---

$ARGUMENTS

# Make a game, start to finish

Prove the riskiest thing first, keep the game playable every day, and let the stores
shape the plan from the start instead of surprising you at the end.

For an existing game, play it, place it on the path below, and work on the first stage that
is not yet true. For a new one, make the creative calls yourself unless they were given.

[The bar](../../shared/bar.md) holds the fixed rules for native resolution, smooth frames,
mobile size, touch, and evidence. Read it before you build.

| Stage | It is done when | Skill |
|---|---|---|
| Idea | One sentence says what the player does and why it is fun; one says who will buy it and where they will see it | `/game:gameplay` |
| Prototype | Plain shapes, and someone wants another go | `/game:gameplay` |
| Slice | A few minutes at final quality, running on the weakest target device | `/game:visuals`, `/game:test` |
| Production | Content fills the proven loop; every build runs on every platform | all |
| Test | Strangers finish the first session with no help; frame rate and native resolution hold | `/game:test` |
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
- **Engine.** Choose by target platforms, the look, and what the team knows. Check that
  each store you want has a real export path, consoles above all. For an existing game,
  keep its engine. For Unreal, use [the low-spec fork](references/unreal.md): agents can
  drive it, and it runs on cheap phones. Start with a minimal proven stack from
  [tools](../../shared/tools.md) (for example, a renderer, real physics such as Rapier,
  an editor MCP bridge, and Playwright for web) rather than hand-rolling physics or
  installing a sprawling toolchain.
- **Factual assets.** Keep real logos, copy, brand hex colors, and measured dimensions
  separate from creative choices. Read facts from reference files and list missing ones
  rather than inventing stand-in brand assets.
- **One core, thin edges.** Keep rules, economy, pricing, caps, and paywall gates apart
  from rendering, input, storage, purchases, and platform services, so each port is a thin
  layer. Pure deterministic modules with a seed give you replays, bots, balance runs, and
  fast unit tests (or formal checks with `/lemmascript:convert-project`).
- **Explicit phases.** Model any feature or UI lifecycle that would need three or more
  related boolean flags (paywalls, ad flows, loading, cutscenes) as a phase state machine
  with pure transition tests, to avoid stuck screens and soft locks.
- **Safe dev builds.** Guard physical-device dev builds so they never silently fall back
  to production APIs or live ad units without explicit intent.
- **Multiplayer.** Server authority, prediction or rollback, cheating, and matchmaking shape
  the whole codebase. Adding them later is close to a rewrite.
- **Saves.** Give the format a version from the first build, migrate old ones, and decide what
  happens when two devices disagree.
- **Controls and screens.** On phones, choose a scheme made for touch before you accept a
  joystick, plan large targets, and design for every iPhone Duo hinge state from the start.
- **Size.** A mobile game stays under 800 MB in total. That decides early how much is made by
  code and how much is shipped as files.
- **Budgets.** Frame rate, memory, and download size on the weakest device.
- **Money.** Premium, free with ads, purchases, or a subscription. It shapes the loop, so
  it cannot be added at the end.
- **Accounts and names.** Developer accounts, name and trademark checks, and console
  enrollment take weeks of waiting. Start them during the prototype.

Set up builds, crash reports, and a few analytics events with the slice, not at launch.
Put the store page up as soon as the game looks like itself, because an audience takes
longer to build than a game.

## Hand over

Report the stage the game is at, what you built, the calls you made, what is measured and
what is only believed, and the next thing that would most improve its chances.
