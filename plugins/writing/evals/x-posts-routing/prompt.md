---
description: A request to turn a dull product update into a high-reach, bookmark-worthy X post should route to x-posts and deliver a sharp paste-ready draft with no cheap bait.
tags: [routing, posting-for-virality, x]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Turn this dry changelog note into an X post people will actually bookmark and share:

"We updated our CI runner to reuse Docker layers from S3 instead of rebuilding on every PR. Average build time dropped from 9m 40s to 2m 15s across 400 daily runs. It costs about $18/month extra in storage."
