---
description: "A horde game that may choke loads test and gets a repeatable overload scene with planned degradation at native resolution."
tags: [knowledge, test]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our horde survival game runs fine in normal waves, but I am worried it falls apart when a late run gets crazy. Set up a way to stress it, find what breaks first, and keep it playable when it is overloaded.
