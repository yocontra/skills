---
description: Oblique routing — creeping p99 latency with no named cause is a perf sweep and should route to audit:audit (performance mode).
tags: [routing, performance]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our p99 has been creeping up for a month and the dashboards do not tell us why. Nothing is failing, it is just getting slower and slower. Go through this service and tell me where the time is going.
