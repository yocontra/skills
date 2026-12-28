---
description: "Store icons, captioned screenshots, header assets, and Play feature graphic load publish and cover 60x60 pt testing, dark/tinted/adaptive icons, exact store sizes, Public Player View staging, and md5 dedup."
tags: [routing, publish, aso, icons]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Design and build high-converting App Store and Google Play icons (including iOS dark and
tinted plus Android adaptive), captioned screenshots across our store locales, iOS header
assets, and a Play feature graphic for our mobile action game.
