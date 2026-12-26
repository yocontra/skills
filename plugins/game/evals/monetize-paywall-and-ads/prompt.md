---
description: "AdMob rewarded/interstitials and a 7-day-trial subscription load monetize and cover ATT/UMP order, SSV dual caps, app-ads.txt, and refund/grace handling."
tags: [routing, monetize, ads, subscriptions]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Wire AdMob rewarded ads, interstitials, and a monthly/annual Pro subscription with a 7-day
free trial into our iOS and Android game using RevenueCat. Lay out the architecture,
consent flow, caps, paywall timing, and refund handling.
