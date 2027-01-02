---
description: "A review flags a cache and longer timeout that hide an N+1."
tags: [knowledge, review]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Review this local change before I push it. It fixes the report endpoint timeouts; accounts have up to 5,000 orders. This is the whole new file, `reports.py`:

```python
REPORT_TIMEOUT = 120  # was 10, requests were timing out

@cache(ttl=300)
def account_report(account_id):
    orders = db.query("SELECT * FROM orders WHERE account_id = %s LIMIT 5000", account_id)
    return [render(o, db.query("SELECT * FROM customers WHERE id = %s", o.customer_id)) for o in orders]
```
