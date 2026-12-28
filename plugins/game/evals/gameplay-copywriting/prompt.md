---
description: "In-game copywriting loads gameplay and covers 1-page voice bible, verb-first microcopy budgets, numbers-first tooltips, honest retry/paywall copy, +35-40% i18n/ICU expansion safety, and pseudo_loc.ts QA."
tags: [routing, gameplay, copywriting, ux]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our mobile strategy game's in-game text feels wordy and robotic: buttons are vague,
tooltips hide stats inside lore, tutorial popups dump paragraphs, loss screens feel
flat, and German buttons clip off screen. How should we rewrite and standardize our
in-game copy across the whole game?
