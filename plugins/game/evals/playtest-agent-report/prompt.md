---
description: "Spawning an autonomous agent to playtest a game build loads playtest and covers the blind-first 2-pass protocol, all 5 feedback pillars, quantitative scripts, measured-vs-taste reporting, and cleanup."
tags: [routing, playtest, qa, agent]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Spawn an autonomous AI agent to playtest our playable web + mobile game build and give
us a complete feedback report covering visuals, bugs and performance, sharp edges,
whether it is actually fun, and difficulty/balance tuning. We have the preview URL and
an iOS simulator build ready.
