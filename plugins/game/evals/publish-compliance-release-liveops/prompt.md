---
description: "CI release engineering, store compliance (4.3a/privacy/deletion), and post-launch live-ops load publish and cover release_preflight.ts, R8/OTA/symbolication, kill switches, Android Vitals, and store_reviews_watch.ts."
tags: [routing, publish, release, compliance, liveops]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Set up our CI/CD release pipeline, App Store and Play Store compliance (we ship 4 games
a month with AdMob, RevenueCat, PostHog, and AppsFlyer), crash symbolication, and
post-launch live-ops and kill switches.
