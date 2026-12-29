---
description: A defect that a canary caught and that was then reverted is a near miss in the retro, not a regression.
tags: [retro, behavior]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Build the team retro packet for last month from these events:

- The canary for the job scheduler deploy failed health checks on the 6th. The change was reverted from the canary; it never reached production.
- The billing export shipped to production on the 14th with a rounding defect. It was rolled back the same hour, before any customer ran an export.

Categorize each event.
