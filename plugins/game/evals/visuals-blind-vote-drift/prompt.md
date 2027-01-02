---
description: "A game that turned harsh after many winning critic rounds loads visuals and gets calibrated judging, not more rounds."
tags: [knowledge, visuals]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our agents polished the lighting and ground textures of our Godot game all night. Every change won its blind A/B against the previous version, but this morning the game looks harsh and tiring. How do we find what went wrong and set up the judging so it does not happen again?
