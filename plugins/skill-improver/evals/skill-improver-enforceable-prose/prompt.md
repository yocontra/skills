---
description: "Enforceable rules move to checks that are proven on a real violation; judgment stays."
tags: [knowledge]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our skill has these three lines. What should happen to each one?

1. "Never import from `src/internal` outside the core package."
2. "`createUser` takes a name and an email and returns a User."
3. "Prefer deleting a feature flag over adding a second one when the rollout is finished."
