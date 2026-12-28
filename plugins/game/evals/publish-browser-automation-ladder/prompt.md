---
description: "Multi-portal launch tasks load publish and follow Tier 1 API/CLI -> Tier 2 harness browser control -> Tier 3 owner-only gates."
tags: [routing, publish, automation]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Please finish launching our Android game on Google Play, copy Meta's Android Install
Referrer Decryption Key into our secrets, map our AppsFlyer-to-Meta postback events,
and submit the Steamworks AI Content Survey. Do not ask me to do portal clicks unless
there is genuinely no other way.
