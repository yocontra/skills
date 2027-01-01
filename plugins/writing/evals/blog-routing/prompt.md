---
description: Rough engineering notes turned into a technical blog post should route to blog, open directly on the result without throat-clearing, use claim-bearing subheadings, and keep exact tradeoffs.
tags: [routing, posting-for-virality, blog]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Draft a technical blog post from these rough notes:

- Moved our session lookup cache from Redis round-trips to an in-process LRU per worker
- p99 latency dropped from 420ms to 38ms
- Costs 180MB extra RAM per worker process
- Caveat: revoking a session can stay stale for up to 15 seconds while the TTL expires
- Rejected memcached because it still kept a network hop in the hot path
