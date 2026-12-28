---
description: "Steam GTM, web portals, consoles/catalogs, IP/licensing, Play Families, and creator seeding loads publish and covers Next Fest, Poki/Discord <25 MB, PS/Switch/EGS, asset_license_audit.ts, and age gates."
tags: [routing, publish, steam, web, legal]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We want to launch our indie game across Steam, Poki/CrazyGames/Discord Activities,
PlayStation/Switch (and maybe Apple Arcade or Game Pass), while staying clean on font,
music, open-source, AI disclosures, Google Play Families rules, and creator outreach.
Give us the publishing, legal-hygiene, and GTM plan.
