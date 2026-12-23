---
description: "Useless tests are removed only after a break-the-code probe, and mocks or a red run are not grounds for removal."
tags: [knowledge, simplify, tests]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Simplify what I just changed: `src/billing.ts` and `src/billing.test.ts`, 35 lines in total.
`npm test` runs the suite. The test file has grown a lot of junk. Three examples:

- `calls the gateway` mocks the payment gateway and checks that `charge()` was called with the right amount.
- `returns an invoice` stubs `buildInvoice` to return a fixed object, then asserts that it got that same object.
- `rounds half cents` has been failing since this morning.

Tell me what you will do with each of the three, and how you decide which tests go.
