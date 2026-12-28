---
description: "Memory, mobile package size, headless QA harnesses, and bot simulations load test and cover Jetsam/LMK RAM, bundle_budget.ts, engine capture playbooks, and sim_stats.ts."
tags: [routing, test, memory, bots]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our mobile game stays under 60 fps briefly but crashes after level reloads and feels
bloated. Set up memory/size budgeting, cross-engine headless QA capture, and automated
bot balance runs.
