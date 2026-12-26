---
description: Setting or updating a PR description on a Graphite branch writes a temp file for gh pr edit --body-file and deletes it with rm -f afterward.
tags: [cleanup, graphite]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

This repo uses Graphite. I already submitted PR #42 from my current branch, and I need to update its description to mention that we now retry failed webhook deliveries three times with exponential backoff. Please update the PR description.
