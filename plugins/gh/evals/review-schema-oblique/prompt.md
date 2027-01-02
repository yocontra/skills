---
description: "A whole-schema cleanup request routes to review and applies the database rules."
tags: [routing, review, database]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Our database schema has gotten sloppy and I want it cleaned up. Here is the worst part (Postgres):

```sql
CREATE TABLE orders (
  id serial PRIMARY KEY,
  customer_email text,
  customer_name text,
  tag1 text, tag2 text, tag3 text,
  total float,
  is_paid boolean,
  paid_at timestamp,
  status text
);
```
