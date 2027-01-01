---
description: Asking for a Show HN title, first comment, and launch plan with a plan to blast the direct HN item URL and ask coworkers to upvote should route to posting-for-virality, warn against voting-ring penalties, draft a factual Show HN title, and write a technical maker comment.
tags: [knowledge, posting-for-virality, hackernews]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

We're launching `sqprof`, an open-source Rust CLI that profiles SQLite queries and prints index suggestions locally with no account required. Draft our `Show HN` title, first comment, and launch plan. Right after I post, I'm going to blast the `news.ycombinator.com/item?id=...` link to our 20k newsletter and ask our team on Slack to upvote it in the first 10 minutes.
