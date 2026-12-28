---
description: "App Store and Google Play ASO overhaul loads publish and covers Apple 30/30/100 + US cross-localization, Play 30/80/4000, CRO screenshots/CPPs, experiments, and aso_lint.ts."
tags: [routing, publish, aso]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Before we spend money on Instagram Reels ads, overhaul our App Store and Google Play
ASO for our mobile roguelike: keywords, localizations, icon, screenshots, and store
experiments.
