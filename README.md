# skills

Claude Code plugins for adversarial code audits, GitHub PR workflows, spec-driven
planning, SRE, engineering management, on-device ML, security research, game
creation, and asset generation. Every skill acts and then reports instead of stopping for approval,
stays inside a description and body budget, and ships with a behavioral eval suite.

They work in Claude Code as plugins, and in Google Antigravity, Codex, OpenCode, pi,
omp, Cursor, Gemini CLI, and other [Agent Skills](https://agentskills.io) harnesses as
plain skill directories.

## Install

With Node.js 18+ and Python 3, run the setup CLI to detect your harnesses, preview the
plan, install Claude Code plugins natively, and link flattened skills into every other
harness:

```bash
npx github:yocontra/skills
```

Setup stores flattened skills in `~/.local/share/agent-skills` and symlinks them into each
harness's global skills folder. Common options:

- `--yes` (`-y`): apply without prompting
- `--client <names>`: target specific harnesses (for example `--client codex,antigravity`)
- `--plugins <names>`: install a subset of plugins (run `npx github:yocontra/skills list` to list all 20)
- `--dry-run`: preview changes without writing files
- `--uninstall`: remove symlinks, flattened files, and plugins installed by setup

### Per-harness install

| Harness | Default location or native install | Target with `--client` |
| --- | --- | --- |
| Claude Code | Native marketplace (`yocontra/skills`) | `--client claude` (`--flat-claude` for `~/.claude/skills`) |
| Google Antigravity | `~/.gemini/config/skills` | `--client antigravity` (or `agy`) |
| Codex | `~/.codex/skills` | `--client codex` |
| OpenCode | `~/.config/opencode/skills` | `--client opencode` |
| omp | `~/.agents/skills` | `--client omp` |
| pi | `~/.pi/agent/skills` | `--client pi` |
| Cursor | `~/.cursor/skills` | `--client cursor` |
| Gemini CLI | `~/.gemini/skills` | `--client gemini` |
| Other Agent Skills | `~/.agents/skills` | `--client agents` |

<details>
<summary>Claude Code manual install and team .claude/settings.json</summary>

```bash
/plugin marketplace add yocontra/skills
/plugin install audit@skills          # or any plugin below
```

To give everyone on a project the same plugins, commit a `.claude/settings.json`.
Claude Code offers to add the marketplace and install the plugins when a teammate
trusts the folder:

```jsonc
// .claude/settings.json
{
  "extraKnownMarketplaces": {
    "skills": { "source": { "source": "github", "repo": "yocontra/skills" } }
  },
  "enabledPlugins": {
    "audit@skills": true,
    "gh@skills": true,
    "refine@skills": true
  }
}
```

[This repo's own `.claude/settings.json`](.claude/settings.json) enables every plugin.

For non-Claude harnesses (Codex, OpenCode, Antigravity, omp, pi, Cursor) on the same project, link the project's `@skills` plugins into `.agents/skills/` (and ignore `.agents/.skills-cache/` + managed links in `.gitignore`):

```bash
npx github:yocontra/skills project . --yes
```

</details>

<details>
<summary>Install from a local clone and what flattening adapts</summary>

From a local clone, run either `node scripts/setup.mjs` or invoke the flattener directly:

```bash
git clone https://github.com/yocontra/skills && cd skills
node scripts/setup.mjs
# or run the flattener directly:
python3 scripts/flatten-skills.py --link codex,agents,opencode,antigravity
```

`scripts/flatten-skills.py` flattens every plugin skill and portable command
(`openspec-setup`) into self-contained directories (named `<plugin>-<skill>`), resolves
`${CLAUDE_PLUGIN_ROOT}` and relative paths, strips Claude-only frontmatter keys,
rewrites `/plugin:skill` names, and appends a `Harness compatibility` section when a
skill references Claude-specific primitives. Re-run after `git pull`; it removes only what
it created. Plugin hooks stay Claude Code-only.

</details>

## Plugins

### Code quality

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [audit](plugins/audit/) | `/audit:bugs`, `/audit:performance`, `/audit:docs`, `/audit:layers`, `/audit:exhaustive` | Adversarial code and doc auditing (bugs, performance, stale docs/comments) via hunter/skeptic/referee trios, dependency layering from a generated package graph, plus exhaustive 100%-coverage fixed-set sweeps |
| [api-design](plugins/api-design/) | `/api-design:api-design`, designing or auditing module boundaries | Design or audit an API, module boundary, or codebase structure using six design lenses and real call-site ergonomics |
| [refine](plugins/refine/) | `/refine:simplify` | Improve changed code — simplify the current diff for reuse, redundancy, and structure with an adversarial behavior-preservation pass, then remove tests proven useless |
| [lemmascript](plugins/lemmascript/) | `/lemmascript:convert-project` | Convert a whole TypeScript project to LemmaScript — Dafny-proved `//@` contracts on every function that fits, as small stacked PRs with a minimal repo footprint |

### Planning and execution

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [workflow](plugins/workflow/) | `/workflow:go-time`, an approved plan or OpenSpec change to ship; `/workflow:bug-bash`, a GitHub Issues backlog to triage | Execute approved work end to end — parallel implementers, sized self-review, E2E matrix, PR, CI and feedback, merge, cleanup. Bug bash triages issues with repro and skeptic agents, posts replies, and fans out go-time fixers. `/workflow:broadcast` sends a non-disruptive FYI to the other Claude sessions on this machine, grouped by repo |
| [openspec](plugins/openspec/) | `/openspec:openspec`, `/openspec:*`, "set up openspec" | OpenSpec spec-driven planning — unified `openspec` skill (propose, explore, apply, update, sync, archive) and `/openspec:*` commands via the `openspec` CLI, plus `/openspec:setup` to adopt it in a repo and migrate existing plans |

### GitHub and PRs

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [gh](plugins/gh/) | PRs, reviews, checks, GitHub, worktrees | GitHub CLI — `pr` (commit, push, open, update, rebase), `review` (code review + one-screen PR brief), `monitor-pr`, `worktree`, plus raw `gh` commands for issues, checks, and GraphQL |
| [graphite](plugins/graphite/) | `gt`, stacked PRs | Graphite CLI stacks — create, submit, restack, sync, merge, and work review feedback across a stack |

### Operations

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [sre](plugins/sre/) | Outages, on-call, incidents, logs, errors, runbooks, PIR | Site reliability — `ops` (PagerDuty, Sentry, Splunk) and `rca` (PIR/RCA authoring, CA filing, anti-drift service runbooks) |

### Agent tooling

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [agent-ready](plugins/agent-ready/) | New project, "make this repo agent-ready", first-time setup | `/agent-ready:uplift` audits a repo (CLIs, auth, MCP servers, env vars, permissions, CI, test/lint/build commands), reports gaps, and applies the CLAUDE.md, settings, hooks, and docs changes plus an agent SDLC audit with quick wins (`--report`: read-only) |
| [agent-cost-report](plugins/agent-cost-report/) | Agent cost, token spend, cache rewrites | Claude Code spend report from local transcripts: subagent share, idle-gap cache rewrites by cause, tool errors, hook denials |
| [skill-improver](plugins/skill-improver/) | "Review my skill", SKILL.md or plugin audits | Reviews and fixes skills and plugins against this repo's budgets and anti-patterns; ships `lint-skill.mjs` |

### Status and management

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [status](plugins/status/) | `/status:standup`, `/status:weekly` | Daily Slack standup and weekly management status from git commits, PRs, and issues |
| [manager](plugins/manager/) | 1:1 prep, team health, retros, self-review, yearly rollup | Engineering-manager toolkit — `prep-1on1` (any direction), `team-health` (live pulse + retro packets), and `annual-review` (self-review + yearly rollup) |

### Writing

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [writing](plugins/writing/) | `humanizer`, `posting-for-virality` | Natural prose polish plus organic-reach mechanics across X, Hacker News, Reddit, LinkedIn, Product Hunt, Reels/TikTok/Shorts, blogs, Bluesky, Threads, and Lobsters |
| [startup-namer](plugins/startup-namer/) | Company, product, or app names | Batches of name candidates vetted for domains, WHOIS, USPTO trademarks, and SEO competition |

### Security

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [security](plugins/security/) | Source security audit, live URL/API pentest, or binary/APK/firmware reversing | Unified security router: adversarial source-code audits with offline scanners, authorized black-box live pentesting, and REA-first reverse engineering of compiled artifacts |

### On-device ML

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [mobile-ml](plugins/mobile-ml/) | Core ML/ANE, Android NPU/GPU/CPU, GGUF/AWQ/GPTQ/ONNX | On-device mobile ML router covering Core ML/ANE, ExecuTorch/LiteRT/ORT/Gemini Nano on Android, and cross-platform quantization |

### Games

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [game](plugins/game/) | `/game:create`, `/game:visuals`, `/game:gameplay`, `/game:playtest`, `/game:test`, `/game:publish`, `/game:monetize` | Make a cross-platform game from idea to launch (web, Unreal, Unity, Godot): AAA visual quality, fun and feel, in-game/ASO/ad copywriting, autonomous playtesting and testing at smooth frame rates and native resolution, publishing (ASO assets, Reels ads, app stores, TV, Steam, Xbox), and monetization with analytics. Bundles the OpenGame [Game UI](https://opengame.io/gui) and [Game Character](https://opengame.io/gcd) MCP servers |

### Assets

| Plugin | Trigger | Description |
|--------|---------|-------------|
| [asset-gen](plugins/asset-gen/) | `/asset-gen:asset-gen` (images, SVGs, SFX, music, video, 3D) | Unified asset generator: raster images and traced SVG icons (Gemini), sound effects and music (ElevenLabs), video (Veo, Seedance), and GLB 3D models (Meshy). Keys come from env |

## Development

### OpenSpec sync

The workflow files under `plugins/openspec/skills/openspec/references/` are unmodified copies from the OpenSpec CLI at the version pinned in `plugins/openspec/openspec-version`. Never edit them; local rules go in that skill's `SKILL.md`. To sync them:

```bash
make sync-openspec
```

### Linting

```bash
make hooks        # Run every hk commit hook on all files (whitespace, EOF, YAML, large files, merge conflict, private key, ruff, Vale, evals, cost, tests)
```

### Prerequisites

- [mise](https://mise.jdx.dev) -- installs the pinned tools in `mise.toml` (Node, uv, `hk`, ruff, `ty`): run `mise install`
- [`hk`](https://hk.jdx.dev) -- Git hook manager: run `hk install --mise` once per clone
- [uv](https://docs.astral.sh/uv/) -- Python package manager (runs the Python test suites)

## Plugin structure

Each plugin follows this layout:

```
plugins/skill-name/
├── .claude-plugin/
│   └── plugin.json        — Plugin metadata (name, description, version, keywords)
└── skills/
    └── skill-name/
        ├── SKILL.md       — Core workflow and process (under 500 lines)
        └── references/    — Optional detailed reference docs
            └── topic.md   — Loaded on-demand when linked from SKILL.md
```

## Contributing

1. Create a new plugin directory under `plugins/` following the structure above
2. Keep SKILL.md under 500 lines -- use `references/` for detailed content, linked from the body
3. Include frontmatter with `name`, `description`, and `effort` in SKILL.md
4. Write the skill to act, then report: no approval gates, defaults over questions, and any follow-up questions batched after the draft. Ask only when the request is ambiguous in a way that changes the work, or before destroying data the task did not ask to destroy (see "Autonomy" in [CLAUDE.md](CLAUDE.md))
5. Add plugin.json with name, description, version, author, keywords, and skills path
6. Add an entry to `.claude-plugin/marketplace.json`
7. Add an eval suite under `plugins/<plugin>/evals/` (see the `plugin-evals` skill)
8. Run `make pre-commit` to verify the lint, workflow, eval, and cost checks pass
9. Test the plugin by installing it locally
10. Open a PR

## License

MIT; see [LICENSE](LICENSE). The openspec plugin and the writing plugin's humanizer skill build on MIT-licensed upstream work; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
