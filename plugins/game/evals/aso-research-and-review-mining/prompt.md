---
description: "ASO research and v1.4.0 review audit load publish and cover intent buckets, 3-variant (N/30) drafts, power-law tiers, curve shapes, and store_reviews_watch.ts regression splitting."
tags: [routing, publish, aso, reviews]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We want to overhaul ASO for our indie puzzle game and audit the last 80 App Store
reviews after v1.4.0 shipped. Give us a structured keyword/competitor research plan,
metadata drafts, and a review-mining workflow that separates new regressions from
chronic complaints.
