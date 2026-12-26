---
name: openspec
effort: medium
description: "OpenSpec spec-driven change workflow — propose a change, explore ideas before or during an OpenSpec change, apply tasks, update artifacts, sync delta specs, or archive completed changes. Use only for OpenSpec changes, specs, or /openspec: commands (not generic coding or non-OpenSpec brainstorming)."
argument-hint: "[propose | explore | apply | update | sync | archive] [change-name]"
allowed-tools: Bash(openspec:*) Bash(mkdir:*) Bash(mv:*)
license: MIT
compatibility: Requires openspec CLI.
---

$ARGUMENTS

# OpenSpec Workflow

Spec-driven planning, implementation, spec syncing, and archiving via the `openspec` CLI.

## Routing

| Phase / Intent | Reference | Slash command |
|---|---|---|
| Propose a new change (create change + proposal, specs, design, tasks) | [references/propose.md](references/propose.md) | `/openspec:propose` |
| Explore ideas, weigh options, investigate problems (no code writes) | [references/explore.md](references/explore.md) | `/openspec:explore` |
| Implement tasks from an active change | [references/apply.md](references/apply.md) | `/openspec:apply` |
| Revise existing planning artifacts and keep them coherent | [references/update.md](references/update.md) | `/openspec:update` |
| Sync delta specs from a change into main specs without archiving | [references/sync.md](references/sync.md) | `/openspec:sync` |
| Archive a completed change in its landing PR (before merge) | [references/archive.md](references/archive.md) | `/openspec:archive` |

Read the matching reference before running any step.

## Store selection & project check

**Store selection:** If the user names a store (a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on commands that read or write specs and changes (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`). Treat `--store <id>` as sticky for the rest of the workflow (append it to every unscoped example in the references). Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Project check:** Before the first step that writes anything (`new change`, `archive`, `sync specs`, or authoring an artifact file), confirm the project has a root: run `openspec list --json` (with `--store <id>` when a store is selected) and read `root`. A root object means the project is set up. `"root": null` means there is no `openspec/` directory here (the command also exits non-zero, which is that answer rather than a broken CLI — read the JSON instead of retrying or working around it).

- **Unresolved declared store:** when a `status` error starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), stop before writing and show that error's `message` and `fix`.
- **Auto-selected with no root:** if you chose this skill yourself without the user naming OpenSpec, this skill, or `/openspec:`, stop using OpenSpec and answer normally — do not mention or suggest OpenSpec setup.
- **Explicit OpenSpec request with no root:** stop before writing and ask whether to set this project up (`openspec init` or `/openspec:setup`), target an existing store (`--store <id>`), or continue without OpenSpec. Wait for their answer.

Never create the root as a side effect: do not run `openspec init` until requested, do not hand-create `openspec/` files, and do not let a command create it.
