---
description: "Gratifying dopamine-aligned SFX and synchronized haptics design loads gameplay and covers RPE anticipation/resolution arcs, 3-layer SFX, round-robin anti-fatigue, <20 ms audio-haptic binding, LRA/ERM adaptation, and no LDWs."
tags: [routing, gameplay, audio, haptics]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We are building a mobile puzzle-action game and the hits and combos feel flat. Using
neuroscience and haptics research, how should we design gratifying sound effects and
synchronized haptics that feel amazing on the hundredth run without ear fatigue or dark
patterns?
