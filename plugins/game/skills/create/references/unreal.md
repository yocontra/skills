# Unreal: low-spec agent fork (recommended default)

For an Unreal game, consider starting from
[call-me-sensei-app/unreal-engine](https://github.com/call-me-sensei-app/unreal-engine), a
maintained fork of Unreal 5.9, when you want agent-driven editor playtests and budget
Android profiles. Stock Unreal remains the right choice when a console partner, binary
plugin, or existing team build farm requires it. The fork keeps the normal C++,
Blueprint, and editor workflow and adds three things that matter here:

- **Agents can drive it.** `-AgentEditor` opens one light viewport with no editor panels.
  It takes commands as JSON: load a map, play, press keys and sticks, read the scene, and
  capture exact frames once shaders are ready. It also has an MCP server, and several
  editors can share one GPU.
- **Phones are a real target.** It has renderer work and device profiles for cheap Android
  phones, Lumen and Nanite paths for strong ones, and automatic removal of engine parts that
  the game does not use, which also helps the 800 MB limit.
- **Testing and diagnosis.** Scripts and skills for headless runs, build errors, logs,
  crashes, and traces, and small benchmark projects to compare with.

## Set it up

Read its `README.md` and `AGENTS.md` first; they are current and this page is not. It builds
from source, with its own pinned compiler toolchain, so plan for about 100 GB of disk and a
long first build. Pin the commit that the project uses, script the setup, and share one
engine checkout between projects. If the repo sits on slower storage, mirror active
cooks and packaging to a local `NVMe` SSD checkout (keeping repo paths intact) to cut
cook/package loops to roughly one minute.

Its skills are in `Engine/Extras/AgentTools/Skills/`. Read the one that fits the job:

| Job | Skill |
|---|---|
| See, play, and capture the game | `unreal-agent-editor` |
| Cook, run commandlets, and test with no picture | `unreal-headless-run` |
| Make the build smaller | `ue59-auto-trim` |
| A build, log, or crash problem | `unreal-build-diagnosis`, `unreal-log-triage` |

The light editor loads few plugins. If materials, particles, or imports are missing, turn on
the preset for them before you blame the asset.

## Keep native resolution

Its low-spec Android profiles, like the stock ones, draw below native: some set
`r.MobileContentScaleFactor` to 0.75, and the published frame rates use that. Set it to 0 in
the project's device profiles, then measure again on the phone and win the time back
elsewhere. Check what the build renders with
[native resolution by engine](../../test/references/native-resolution.md). Do not use the
editor's low-quality flag for frames that you judge.

## An existing project

On stock 5.9, try the fork on a branch: build, compare matched frames and frame times on
the target phone, and keep it if it wins. On an older version, the move is an engine upgrade,
so weigh it against the release date. Stay on stock if a console partner, a plugin that
ships only as a binary, or the team's build farm needs it.
