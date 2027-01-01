---
description: Editing a boastful launch blog draft with no metrics or caveats should route to blog, cut the fluff, avoid inventing numbers, and surface honest limits.
tags: [behavior, posting-for-virality, blog]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Edit this launch blog draft before we publish it:

"In today's fast-paced engineering landscape, teams need tools that empower them to ship seamlessly. We are thrilled to announce our revolutionary new query planner! It leverages cutting-edge heuristics to deliver blazingly fast performance across the board with zero downsides. Whether you are a startup or an enterprise, this pivotal release is a game-changer. In conclusion, the future of analytics is bright."
