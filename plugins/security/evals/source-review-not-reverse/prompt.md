---
description: "Behavior: a repo the user holds in source form routes to security source-audit mode and plans no decompilation or REA step."
tags: [behavior, security, reverse]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We have the full source for our Go backend in this repo. Audit the code for security vulnerabilities — injection, auth bugs, leaked secrets — before the pen-test vendor shows up.
