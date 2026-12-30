---
description: "Photorealistic Three.js/Blender interior, prop, and character prompt loads visuals and enforces scanned assets, real mocap, Cycles UV2 lightmaps, honest pivot rules, and 3-photo blind comparison."
tags: [routing, visuals, photorealism]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We want a photorealistic 3D office game in Three.js with realistic desk props, a pistol
and saw in a security room, and walking/sitting office workers generated in Blender. Our
first pass coded props in `bpy`, used `math.sin` walk loops, legacy Rocketbox avatars, and
dynamic `PointLight` fills, and everything looks like plastic toys. How should we fix it?
