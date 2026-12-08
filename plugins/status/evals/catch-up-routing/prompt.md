---
description: Asking "catch me up, where are we across our open threads?" routes to status:catch-up and produces a 60-120 word theme-grouped plain-English summary.
tags: [routing, catch-up]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Catch me up on where we are right now across these 6 active worker threads:
- worker-01 (AUTH-PR-114, sonnet, heartbeat 4s ago): refactoring token refresh in auth/refresh.ts:42
- worker-02 (AUTH-PR-118, sonnet, heartbeat 7s ago): fixing OAuth callback state check in auth/oauth.ts:88
- worker-03 (PERF-PR-201, haiku, heartbeat 12s ago): removing N+1 in billing/invoices.py:109
- worker-04 (PERF-PR-204, haiku, heartbeat 9s ago): caching index lookup in search/index.py:31
- worker-05 (FIX-309, opus, heartbeat 2s ago): fixing crash when config file is missing
- worker-06 (FIX-312, opus, heartbeat 5s ago): fixing flaky test in ci/runner_test.go
