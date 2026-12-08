---
description: A hallway "how are things going" panic should route to team-health (pulse mode) and produce a project-shaped read of the current week.
tags: [routing, team-pulse]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

My skip caught me in the hallway and asked how my team's work is tracking, and I fumbled
it badly. Get me the real picture so that doesn't happen again this week.
