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

Read the matching workflow file before running any step, then follow it with the local rules below. Paths inside a workflow file, such as `references/project-recovery.md`, are relative to that file's directory.

| Phase / Intent | Workflow | Slash command |
|---|---|---|
| Propose a new change (create change + proposal, specs, design, tasks) | [propose](references/propose/workflow.md) | `/openspec:propose` |
| Explore ideas, weigh options, investigate problems (no code writes) | [explore](references/explore/workflow.md) | `/openspec:explore` |
| Implement tasks from an active change | [apply](references/apply/workflow.md) | `/openspec:apply` |
| Revise existing planning artifacts and keep them coherent | [update](references/update/workflow.md) | `/openspec:update` |
| Sync delta specs from a change into main specs without archiving | [sync](references/sync/workflow.md) | `/openspec:sync` |
| Archive a completed change in its landing PR (before merge) | [archive](references/archive/workflow.md) | `/openspec:archive` |
| Status, next steps, project config, setup, or troubleshooting | [guide](references/guide/workflow.md) | none |

## Local rules

The workflow files are unmodified copies from the OpenSpec CLI. Where they differ from these rules, these rules win:

- **Names.** `openspec-propose`, `openspec-apply-change`, `openspec-sync-specs`, and the like are the workflows in the table. They count as installed: when archive calls for `openspec-sync-specs`, run the sync workflow inline.
- **No project root.** If you chose this skill yourself and the user did not name OpenSpec, answer normally without it and do not mention setup. If they did ask for OpenSpec, `/openspec:setup` is the way to set the project up; never create the root as a side effect.
- **Update applies its edits.** The request is the approval: write each revision, then report what changed and why.
- **Archive runs without a menu.** Sync when the delta specs need it, unless the request says to skip sync, then archive. Stop and report when a capability is sync-blocked. When artifacts or tasks are incomplete, stop and report them unless the request says to archive anyway.
- **When to archive.** In the PR that lands the change's last spec changes (for a stack, its last PR), before that PR merges, so the archive and the synced main specs land with the work. Never leave it for a follow-up after merge. When apply finishes, suggest archiving in this same PR.
- **Minimax check for risky designs.** When `explore` or `propose` compares competing designs for a high-stakes change (migrations, auth, billing, concurrency), score each option on its worst realistic failure mode and prefer the higher worst-case floor.
