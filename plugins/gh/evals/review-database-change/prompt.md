---
description: "A schema and query change is reviewed against the database rules."
tags: [knowledge, review, database]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Review this local change before I push it. Production is Postgres with live traffic, `invoices`
has 40 million rows, and we use Drizzle. The whole diff is one new migration and one new query:

```sql
ALTER TABLE invoices ADD COLUMN customer_id bigint REFERENCES customers(id) ON DELETE CASCADE;
CREATE INDEX invoices_customer_idx ON invoices (customer_id);
```

```ts
export const listInvoices = (tenantId?: string) =>
  db.select().from(invoices).where(tenantId ? eq(invoices.tenantId, tenantId) : undefined);
```
