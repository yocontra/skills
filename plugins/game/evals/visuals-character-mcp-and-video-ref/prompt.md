---
description: "Rigged 3D characters and stylized unit animations load visuals and use opengame-gcd MCP, video-ref-to-3D, conceptual-smooth-rigging, per-clip 12-principles QA, and folder isolation."
tags: [routing, visuals, characters]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We need rigged 3D characters for our humanoid heroes and a batch of stylized non-humanoid
tabletop miniature units (hounds, witches, knights) built by parallel agents. How should
we source the models, create animations, and QA every clip before integrating them?
