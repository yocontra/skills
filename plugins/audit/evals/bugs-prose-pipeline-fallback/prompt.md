---
description: "A large target with Workflow unavailable routes a non-teammate run to the prose pipeline using $AUDIT_DIR handoff files, <dataSource:*> wrapping, and fix safeguards."
tags: [generality, bugs, prose-pipeline]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Run `/audit:bugs --fix` on `./services` (about 40 TypeScript files in a git repo). You are the
top-level session (not a teammate or forked worker). Subagent spawning via `Agent` is available,
but the `Workflow` tool is unavailable in this environment. How will you run the audit phases
and apply the fixes?
