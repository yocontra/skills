# Tools worth knowing

Check what the project and this session already have before you install anything. Start
with only the 2–3 tools the game needs (for example, a renderer, physics, and an editor
bridge) instead of installing the whole table. Every entry below is an example option,
not a mandate — prefer the project's existing stack or newer, better tools when they fit
the job. Read the current README for setup.

| Need | Tool | Good to know |
|---|---|---|
| Browser 3D worlds and web games | [three.js](https://github.com/mrdoob/three.js) | 60 fps WebGL/WebGPU scenes in JavaScript |
| 3D scenes and HUDs in React | [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and [Drei](https://github.com/pmndrs/drei) | Cameras, skyboxes, controls, and HUD helpers |
| WebGL/WebGPU 3D browser engines | [PlayCanvas](https://github.com/playcanvas/engine) and [Babylon.js](https://github.com/BabylonJS/Babylon.js) | Full PBR rendering and audio pipelines |
| Rust 2D/3D engine | [Bevy](https://github.com/bevyengine/bevy) | Data-driven ECS architecture |
| Drive the Godot editor | [godot-mcp](https://github.com/Coding-Solo/godot-mcp) | Projects, scenes, and node debugging from an agent |
| Fast 2D/3D physics | [Rapier](https://github.com/dimforge/rapier) | Rust/WASM vehicles, ragdolls, deterministic collisions |
| Drive the Unity editor | [unity-mcp](https://github.com/CoplayDev/unity-mcp) | Scenes, assets, scripts, play mode |
| Unreal itself | [Unreal 5.9 low-spec fork](https://github.com/call-me-sensei-app/unreal-engine) | The default for Unreal games: agent editor, cheap phones, test tools. See [the Unreal page](../skills/create/references/unreal.md) |
| Exact Android and TV | [Exact Android & TV guide](../skills/create/references/exact.md) | API 30+ config, `host.android.television`, ARM splits, and GLES 3.1 shader/fallback path |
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
| Text or image to 3D | [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) | Textured characters and props |
| Post-processing for `three.js` | [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Selective bloom, ambient occlusion, filmic tone mapping |
| GPU particles for `three.js` | [three.quarks](https://github.com/Alchemist0823/three.quarks) | Explosions, sparks, and trails |
| Web Audio synthesis | [Tone.js](https://github.com/Tonejs/Tone.js) | Code-generated soundtracks, engine audio, adaptive music |
| Browser playtest and capture | [Playwright](https://github.com/microsoft/playwright) | Headless web-game input and deterministic frame capture |
| Automatic rigging | [UniRig](https://github.com/VAST-AI-Research/UniRig) | Needs CUDA |
| Text to motion | [HY-Motion](https://github.com/Tencent-Hunyuan/HY-Motion-1.0) | About 24 GB of GPU memory; short clips work best |
| Rig repair, contact, and joint checks | [conceptual-smooth-rigging](https://github.com/gokayfem/conceptual-smooth-rigging) | Blender scripts that measure slip, twist, volume, and snaps |
| 2D skeletal animation | [rigby2d](https://github.com/jaisurya-dev-art/rigby2d) | Runtimes for most engines, with an MCP server |
| Game UI reference | [OpenGame Game UI Database](https://opengame.io/gui) | Bundled here as the `opengame-gui` MCP server |
| Music | [ACE-Step](https://github.com/ACE-Music/ACE-Step-1.5) | Runs locally, on a Mac too |
| Retro sound effects | [jsfxr](https://github.com/chr15m/jsfxr) | JavaScript, instant |
| Voice | [Kokoro](https://github.com/hexgrad/kokoro) | Small and fast |
| Reels, trailer, and changelog cuts | [HyperFrames](https://github.com/heygen-com/hyperframes) and [Remotion](https://www.remotion.dev) | Code-driven HTML or React video composition for `9:16` Reels ads and variants |
| AI cinematic hook clips | Kling, Seedance, Veo 3.1 (via `/asset-gen:asset-gen` or fal.ai) | Start/end-frame anchored `4–15 s` cinema shots paired with real gameplay |
| Meta Reels upload and insights | [Meta Marketing API](https://developers.facebook.com/docs/marketing-apis) | Paused Reels test ad sets and Hook/Hold/IPM/spend insights |
| Store ASO and upload automation | [App Store Connect API](https://developer.apple.com/documentation/appstoreconnectapi) and [Fastlane](https://docs.fastlane.tools) | Scripted metadata, `PPO`, `CPP`, and localized screenshot uploads |
| Steam builds and beta branches | [SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD) | Scripted depot uploads via Steamworks VDF files |
| IAP, subscriptions, and SSV | [RevenueCat](https://www.revenuecat.com) | Cross-store entitlements, paywalls, and ad-reward webhooks |
| Mobile ads and consent | [AdMob and UMP](https://admob.google.com) | Rewarded/interstitial ads and regional consent forms |
| Product analytics and flags | [PostHog](https://posthog.com) | Retention cohorts, funnels, and feature flags |
| Mobile install attribution | [AppsFlyer](https://www.appsflyer.com) | Optional when running paid user acquisition |
| Cheap small-lobby multiplayer (`<= 32` players) | [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/) and [colyseus-cloudflare](https://github.com/yocontra/colyseus-cloudflare) | Zero-idle per-room or tile-based lobbies with optional Wasm physics; see [multiplayer](../skills/create/references/multiplayer.md) |

For images, sound, video, or 3D models from a hosted service, use `/asset-gen:asset-gen`.
