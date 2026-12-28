---
description: "Paywall exit saves, offer queue arbitration, per-user ad tolerance, Meta trial-quality signaling, and regional web-checkout disclosures load monetize."
tags: [routing, monetize, paywalls, ads]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Players keep backing out of our checkout screen, Meta keeps sending us free-trial
cancelers, and forced interstitials are causing churn spikes. How should we design our
silence windows, exit/cancel save flow, offer queue, per-user ad pacing, and web
checkout savings link?
