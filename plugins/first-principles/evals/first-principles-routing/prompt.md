---
description: Challenging an apparent SDK or library limitation routes to first-principles and searches primary sources and lower seams rather than accepting a clumsy workaround.
tags: [routing, first-principles]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Everyone says this audio SDK can't stream 16kHz PCM chunks without buffering 5 seconds first, so we were about to rewrite the UI around batch uploads. Help me verify whether that limit is actually real or if we can break through it.
