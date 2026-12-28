---
description: "Paywall UI compliance and A/B test design load monetize and cover the 3.1.2 trial-toggle ban, 3.1.2(c) prominence, Android/German layout checks, and ITT/SRM test rigor."
tags: [routing, monetize, paywalls, experiments]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our mobile game's subscription paywall has a free-trial toggle switch, puts a derived
"$1.15/week" label larger than "$59.99/yr", and clips on small Android phones in
German. We also want to A/B test a new layout without skewing conversion metrics. What
should we fix and how should we run the test?
