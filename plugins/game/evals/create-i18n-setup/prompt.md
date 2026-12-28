---
description: "Game and store i18n setup loads create and covers typed LocaleProfile registry, RTL/Arabic rules, split catalogs, incremental AI translation with memory/glossary/ICU compile gate, and CI ratchet + store parity."
tags: [routing, create, i18n]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Set up internationalization (i18n) for our mobile game and its App Store and Google Play
pages across 11 languages including Spanish, Japanese, Korean, Simplified and Traditional
Chinese, French, German, Italian, Brazilian Portuguese, and Arabic.
