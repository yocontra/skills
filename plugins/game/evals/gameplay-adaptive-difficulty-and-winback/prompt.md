---
description: "Adaptive difficulty ethics, disclosed bots, lapsed-user return flows, notification opt-out win-back, anti-repetition, and rules vs ML load gameplay."
tags: [routing, gameplay, dda, retention]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Should we adjust puzzle difficulty based on ad eCPM and hide bots with shop skins to
help losing players win? Also, what should returning players see after 3 weeks away,
how do we win back users who turned off notifications, and should we use ML for pacing?
