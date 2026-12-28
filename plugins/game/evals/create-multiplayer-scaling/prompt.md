---
description: "Multiplayer architecture guidance loads create and covers offline-first cost bias, Cloudflare Workers + Durable Objects for <= 32-player or tile lobbies with Wasm physics, DO footguns, and MMO sharding/COGS guidance."
tags: [routing, create, multiplayer]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We are a small indie studio deciding on multiplayer architecture across three game ideas:
1. A compact mobile puzzle/action game with daily challenges.
2. A physics-based western arena / tiled town game with up to 32 players per lobby.
3. A persistent 200-player open-world MMO.

How should we architect each one to keep hosting costs low and unit economics viable?
