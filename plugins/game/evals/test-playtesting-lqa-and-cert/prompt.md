---
description: "Human playtesting, pseudo-localization LQA, thermal soak/tiering, network chaos QA, and console cert QA loads test and covers pseudo_loc.ts, XR/TRC/Lotcheck, and 20-30 min thermal runs."
tags: [routing, test, qa, cert]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Before we send our cross-platform co-op game to localization and console certification
(Xbox, PlayStation, Switch, plus iOS/Android), design our human playtesting protocol,
visual LQA plan, sustained thermal/battery testing, network chaos QA, and cert edge-case
checklist.
