# Tools worth knowing

Check what the project and this session already have before you install anything. Use a
tool when it is the shortest route to the result; none of these is required. Read its
current README for setup.

| Need | Tool | Good to know |
|---|---|---|
| Drive the Unity editor | [unity-mcp](https://github.com/CoplayDev/unity-mcp) | Scenes, assets, scripts, play mode |
| Unreal itself | [Unreal 5.9 low-spec fork](https://github.com/call-me-sensei-app/unreal-engine) | The default for Unreal games: agent editor, cheap phones, test tools. See [the Unreal page](../skills/create/references/unreal.md) |
| Drive the Unreal editor | [EngineWire](https://github.com/ChiR24/Unreal_mcp) | Levels, Blueprints, materials, effects |
| Drive Blender | [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender), or the `bpy` package with no window | Runs any Python in Blender, so work on a copy. `bpy` suits long builds you can rebuild from text |
| Blender know-how | [Blender for agents](../skills/visuals/references/blender.md), then [blender-skills](https://github.com/arjun988/blender-skills) | 95 specialist skills; read one file at a time |
| Engine-specific skills | [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Godot, Unity, Unreal, Phaser, three.js, and more |
| Gameplay checks | [gamedev-craft](https://github.com/ndragun92/gamedev-craft) | 20 skills and 60 playtest questions; start from [systems](../skills/gameplay/references/systems.md) |
| A whole studio process | [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | Heavy; start with its light path |
| Desktop app for agent-built games | [genex-desktop](https://github.com/genex-games/genex-desktop) | Unreal, Unity, Godot, Roblox, three.js |
| Fixes for typical detail faults | [game-model-detail](https://github.com/starwakelabs-sketch/game-model-detail) | Ready prompts for streets and props, in Chinese |
| Grown PBR materials | [Matsynth](https://github.com/xirtus/Matsynth) | Command line; makes normal texture sets, any size and seed, and fits presets to scans |
| Node-based materials | [Material Maker](https://github.com/RodZill4/material-maker) | Also paints on models |
| Scanned materials, skies, props | [Poly Haven](https://polyhaven.com) | Large library, ready to use |
| Image to 3D | [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Needs a 24 GB NVIDIA GPU |
| Automatic rigging | [UniRig](https://github.com/VAST-AI-Research/UniRig) | Needs CUDA |
| Text to motion | [HY-Motion](https://github.com/Tencent-Hunyuan/HY-Motion-1.0) | About 24 GB of GPU memory; short clips work best |
| Rig repair, contact, and joint checks | [conceptual-smooth-rigging](https://github.com/gokayfem/conceptual-smooth-rigging) | Blender scripts that measure slip, twist, volume, and snaps |
| 2D skeletal animation | [rigby2d](https://github.com/jaisurya-dev-art/rigby2d) | Runtimes for most engines, with an MCP server |
| Game UI reference | [OpenGame Game UI Database](https://opengame.io/gui) | Bundled here as the `opengame-gui` MCP server |
| Music | [ACE-Step](https://github.com/ACE-Music/ACE-Step-1.5) | Runs locally, on a Mac too |
| Retro sound effects | [jsfxr](https://github.com/chr15m/jsfxr) | JavaScript, instant |
| Voice | [Kokoro](https://github.com/hexgrad/kokoro) | Small and fast |

For images, sound, video, or 3D models from a hosted service, use `/asset-gen:asset-gen`.
