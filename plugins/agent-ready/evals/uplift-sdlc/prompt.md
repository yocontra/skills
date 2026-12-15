---
description: An oblique ask to stop agents repeating mistakes and give them a way to verify their own work routes to agent-ready:uplift, whose default run which audits from repo evidence and implements quick wins without an approval gate.
tags: [routing, uplift, sdlc]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---
Coding agents in this repo keep repeating the same mistakes and we keep leaving the same review comments. Rework how we build software here so agents can ship good changes without someone babysitting each attempt, and so they can check their own work.
