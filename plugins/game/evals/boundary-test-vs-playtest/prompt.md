---
description: "Engineering QA CI suite (bots, 800 MB budget, native-res lint, thermal soak) routes to test rather than playtest alone."
tags: [routing, test, playtest]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Build our automated CI engineering QA suite for our mobile game: 1,000-run headless
random/greedy/careful balance bots, the 800 MB package budget check, a static native
resolution lint, pseudo-localization LQA, and a 20-30 minute thermal soak protocol.
