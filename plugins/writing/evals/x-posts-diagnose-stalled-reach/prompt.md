---
description: Asking why a provocative X post got 90 replies yet stalled at 6K views should route to x-posts and diagnose asymmetric negative signals and productive friction vs cheap outrage.
tags: [knowledge, posting-for-virality, x]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

I posted a spicy X take calling a popular founder's engineering blog "clueless cargo-culting." It got 90 replies in 2 hours, then completely flatlined at 6K views. Why did the algorithm kill it, and how do I fix my next post?
