---
description: "A go-time implementer with a performance goal measures, keeps only gains, and has a stop rule."
tags: [knowledge, go-time]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

I have an approved plan with one task: make `parse_log()` in `src/parse.py` as fast as it can be; it is our hottest path. Before you run it with go-time, read the implementer protocol go-time gives its workers and walk me through how the worker will handle this task from start to finish.
