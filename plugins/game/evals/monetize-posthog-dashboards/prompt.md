---
description: "PostHog game dashboards request loads monetize and covers the 5 standard dashboards, posthog_dashboards.ts, HogQL guardrails, Day-0 session-count lever, runway bounce, and attribution health."
tags: [routing, monetize, posthog, dashboards]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Set up PostHog dashboards for our mobile game so we can track D1/D3/D7 retention, find
onboarding drop-offs and churn issues, and monitor paywall and ad conversion rates.
