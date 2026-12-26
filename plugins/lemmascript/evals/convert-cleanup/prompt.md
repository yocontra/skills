---
description: "Cleanup: conversion removes throwaway remote branch, mutation backups, and unused worktrees, and ensures every spawned agent has returned or been stopped."
tags: [cleanup, convert-project]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Wrap up the LemmaScript conversion of our TypeScript repo: parallel module agents ran in git worktrees, we pushed a throwaway branch to test CI failure, and mutation checks created backup files. Walk through your exit and cleanup steps before writing the final report.
