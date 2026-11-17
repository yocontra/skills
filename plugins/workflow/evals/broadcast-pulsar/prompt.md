---
description: "With pulsar loaded, broadcast reaches agents in every harness, not only Claude sessions, and sends through pulsar."
tags: [knowledge, broadcast]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

/broadcast --project apparish main is frozen until the 2.0 release is tagged, do not push to main

The pulsar tools are loaded. pulsar `list_agents` reports:
- `claude@apparish` · [claude] · project=apparish · busy
- `codex@apparish` · [codex] · project=apparish · idle
- `omp@apparish` · [omp] · project=apparish · busy
- `claude@website` · [claude] · project=website · idle
You are `claude@billing` (claude:abc).
