---
description: "In audit:docs, confirmed staleness findings marked autoSafe: no are left unedited and listed for manual review while autoSafe: yes items are applied."
tags: [generality, freshen-docs]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Run `/audit:docs` on `./docs` and `./src` in a git repo (no report-only requested). Suppose the
referee phase confirms two stale findings:
- `DOC-001` (`autoSafe: yes`): `README.md` documents `--retries` while the CLI flag is `--attempts`.
- `DOC-002` (`autoSafe: no`): an architecture overview paragraph in `docs/architecture.md` disagrees with the refactored queue module in several ways.

Describe what the fix pass edits, what it leaves untouched, and how the report presents both.
